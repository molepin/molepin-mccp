/**
 * src/chains/polygon.js
 *
 * Mostly identical to bsc.js with different RPC, chain ID, and contract
 * address. Differences:
 *   - Polygon nominal finality is ~128 blocks (heuristic); we use 256 for
 *     production margin. Use a smaller value (32-64) for testnet.
 */
const { ethers } = require("ethers");
const { Queue } = require("bullmq");
const { db } = require("../db");

const RPC = process.env.RPC_POLYGON || "https://polygon-rpc.com";
const TOKEN = process.env.POLYGON_MCCP_TOKEN || "0xa7438bCEbbcc966D76270f7A4b1c17e01064A34f";
const CONFIRMATIONS = parseInt(process.env.POLYGON_CONFIRMATIONS || "256", 10);

const ABI = [
  "event BurnInitiated(uint64 indexed nonce, uint32 indexed dstChainId, address indexed sender, bytes32 recipient, uint256 amount, uint256 feeAmount, bytes32 digest)",
  "event MintCompleted(uint32 indexed srcChainId, uint64 indexed srcNonce, address indexed recipient, uint256 amount)",
];

const deliveryQueue = new Queue("mccp-delivery", {
  connection: { url: process.env.REDIS_URL || "redis://localhost:6379" },
});

async function startPolygonListener(log) {
  const provider = new ethers.JsonRpcProvider(RPC);
  const token    = new ethers.Contract(TOKEN, ABI, provider);

  let lastBlock = await db("relayer_cursor")
    .where({ chain: "polygon" }).first()
    .then(r => r ? r.block : null);
  if (lastBlock == null) {
    lastBlock = (await provider.getBlockNumber()) - 300;
    await db("relayer_cursor").insert({ chain: "polygon", block: lastBlock });
  }
  log.info({ chain: "polygon", lastBlock }, "Polygon cursor loaded");

  setInterval(async () => {
    try {
      const head = await provider.getBlockNumber();
      const safeHead = head - CONFIRMATIONS;
      if (safeHead <= lastBlock) return;

      const events = await token.queryFilter("BurnInitiated", lastBlock + 1, safeHead);
      for (const ev of events) {
        const { nonce, dstChainId, sender, recipient, amount, feeAmount, digest } = ev.args;
        await db("transfers").insert({
          src_chain: "polygon",
          src_chain_id: 137,
          src_nonce: nonce.toString(),
          src_tx: ev.transactionHash,
          src_block: ev.blockNumber,
          dst_chain_id: Number(dstChainId),
          sender,
          recipient,
          amount: amount.toString(),
          fee_amount: feeAmount.toString(),
          digest,
          status: "pending",
        }).onConflict(["src_chain_id", "src_nonce"]).ignore();

        await deliveryQueue.add("deliver", {
          srcChainId: 137,
          srcNonce: nonce.toString(),
          dstChainId: Number(dstChainId),
          recipient,
          amount: amount.toString(),
          digest,
        }, {
          jobId: `polygon-${nonce.toString()}`,
          attempts: 5,
          backoff: { type: "exponential", delay: 30_000 },
        });
      }

      lastBlock = safeHead;
      await db("relayer_cursor").where({ chain: "polygon" }).update({ block: lastBlock });
    } catch (e) {
      log.error({ err: e }, "Polygon listener tick failed");
    }
  }, 5_000);
}

module.exports = { startPolygonListener };
