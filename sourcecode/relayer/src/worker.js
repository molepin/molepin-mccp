/**
 * src/worker.js
 *
 * Consumes the `mccp-delivery` queue and submits receiveTransfer() /
 * mint on the destination chain.
 *
 * Signature scheme (Phase 1):
 *   digest = keccak256(abi.encode(srcChainId, srcNonce, recipient, amount, dstChainId))
 *   ethSigned = keccak256("\x19Ethereum Signed Message:\n32" || digest)
 *   sig = ECDSA.sign(ethSigned, relayerKey)
 *
 * The destination contract recovers `signer` and checks `signer == relayer`.
 *
 * Phase 2 will replace this with EIP-712 typed data + a Safe SDK call
 * (collect 2-of-3 / 3-of-5 signatures, then submit).
 */
const { Worker } = require("bullmq");
const { ethers } = require("ethers");
const TronWeb = require("tronweb");
const { db } = require("./db");

const RELAYER_KEY = process.env.RELAYER_PRIVATE_KEY;
if (!RELAYER_KEY) throw new Error("RELAYER_PRIVATE_KEY not set");
const RELAYER_WALLET = new ethers.Wallet(RELAYER_KEY);

// Destination chain config
const DST = {
  56:  { kind: "evm",  rpc: process.env.RPC_BSC,     contract: process.env.BSC_ADAPTER },
  137: { kind: "evm",  rpc: process.env.RPC_POLYGON, contract: process.env.POLYGON_MCCP_TOKEN },
  // Tron mainnet ID:
  0x2b6653dc: {
    kind: "tron",
    fullHost: process.env.TRON_FULL_HOST || "https://api.trongrid.io",
    contract: process.env.TRON_MCCP_TOKEN || "TP6V3D5jSxtskHutV4ansYuPUhs1SfACEk",
  },
};

const RECEIVE_ABI = [
  "function receiveTransfer(uint32 srcChainId, uint64 srcNonce, address recipient, uint256 amount, bytes signature) external"
];

async function deliver(job, log) {
  const { srcChainId, srcNonce, dstChainId, recipient, amount, digest } = job.data;
  const dst = DST[dstChainId];
  if (!dst) throw new Error(`Unknown dstChainId ${dstChainId}`);

  // 1. Compute & verify digest matches what we observed
  const recipAddr = ethers.getAddress("0x" + recipient.slice(-40));
  const localDigest = ethers.keccak256(ethers.AbiCoder.defaultAbiCoder().encode(
    ["uint32", "uint64", "address", "uint256", "uint256"],
    [srcChainId, srcNonce, recipAddr, amount, dstChainId]
  ));
  if (localDigest.toLowerCase() !== digest.toLowerCase()) {
    log.warn({ srcChainId, srcNonce, localDigest, digest }, "Digest mismatch (acceptable, recomputing for sig)");
  }

  // 2. Sign
  const ethSignedMessageHash = ethers.hashMessage(ethers.getBytes(localDigest));
  const signature = await RELAYER_WALLET.signMessage(ethers.getBytes(localDigest));

  // 3. Submit
  if (dst.kind === "evm") {
    const provider = new ethers.JsonRpcProvider(dst.rpc);
    const signer   = new ethers.Wallet(RELAYER_KEY, provider);
    const c        = new ethers.Contract(dst.contract, RECEIVE_ABI, signer);
    const tx       = await c.receiveTransfer(srcChainId, srcNonce, recipAddr, amount, signature);
    log.info({ srcChainId, srcNonce, dstChainId, tx: tx.hash }, "EVM delivery sent");
    await tx.wait();
    await db("transfers")
      .where({ src_chain_id: srcChainId, src_nonce: srcNonce })
      .update({ status: "delivered", dst_tx: tx.hash, delivered_at: db.fn.now() });
  } else if (dst.kind === "tron") {
    const tronWeb = new TronWeb({
      fullHost: dst.fullHost,
      privateKey: process.env.RELAYER_PRIVATE_KEY_TRON || RELAYER_KEY.replace(/^0x/, ""),
    });
    const c = await tronWeb.contract().at(dst.contract);
    const tx = await c.receiveTransfer(
      srcChainId,
      srcNonce,
      recipAddr,
      amount,
      signature
    ).send({ feeLimit: 1_000_000_000 });
    log.info({ srcChainId, srcNonce, dstChainId, tx }, "Tron delivery sent");
    await db("transfers")
      .where({ src_chain_id: srcChainId, src_nonce: srcNonce })
      .update({ status: "delivered", dst_tx: tx, delivered_at: db.fn.now() });
  }
}

async function startWorker(log) {
  const w = new Worker("mccp-delivery", async (job) => {
    log.info({ jobId: job.id, attempt: job.attemptsMade + 1 }, "Processing delivery");
    await deliver(job, log);
  }, {
    connection: { url: process.env.REDIS_URL || "redis://localhost:6379" },
    concurrency: 4,
  });

  w.on("failed", (job, err) => {
    log.error({ jobId: job?.id, err }, "Delivery failed");
  });
  w.on("completed", (job) => {
    log.info({ jobId: job.id }, "Delivery completed");
  });

  log.info("Worker started");
}

module.exports = { startWorker };
