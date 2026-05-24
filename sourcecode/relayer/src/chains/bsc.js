/**
 * src/chains/bsc.js
 *
 * Listens to BSC adapter (SendInitiated) and BSC token (MintCompleted).
 * Enqueues delivery jobs to the worker queue.
 *
 * Reorg safety: we only act on events that are CONFIRMATIONS_BSC blocks
 * deep. BSC nominal finality is ~15 blocks; we use 20 for margin.
 */
const { ethers } = require("ethers");
const { Queue } = require("bullmq");
const { db } = require("../db");

const RPC = process.env.RPC_BSC || "https://bsc-dataseed1.binance.org";
const ADAPTER = process.env.BSC_ADAPTER || "0x8560428B750093e570497C9eD18B1D08eC176933";
const CONFIRMATIONS = parseInt(process.env.BSC_CONFIRMATIONS || "20", 10);

const ABI = [
  "event SendInitiated(uint64 indexed nonce, uint32 indexed dstChainId, address indexed sender, bytes32 recipient, uint256 amount, uint256 feeAmount, bytes32 digest)",
  "event ReceiveCompleted(uint32 indexed srcChainId, uint64 indexed srcNonce, address indexed recipient, uint256 amount)"
];

const deliveryQueue = new Queue("mccp-delivery", {
  connection: { url: process.env.REDIS_URL || "redis://localhost:6379" },
});

async function startBscListener(log) {
  const provider = new ethers.JsonRpcProvider(RPC);
  const adapter  = new ethers.Contract(ADAPTER, ABI, provider);

  // Resume from last processed block
  let lastBlock = await db("relayer_cursor")
    .where({ chain: "bsc" }).first()
    .then(r => r ? r.block : null);
  if (lastBlock == null) {
    lastBlock = (await provider.getBlockNumber()) - 100;
    await db("relayer_cursor").insert({ chain: "bsc", block: lastBlock });
  }
  log.info({ chain: "bsc", lastBlock }, "BSC cursor loaded");

  setInterval(async () => {
    try {
      const head = await provider.getBlockNumber();
      const safeHead = head - CONFIRMATIONS;
      if (safeHead <= lastBlock) return;

      const events = await adapter.queryFilter("SendInitiated", lastBlock + 1, safeHead);
      for (const ev of events) {
        const { nonce, dstChainId, sender, recipient, amount, feeAmount, digest } = ev.args;
        log.info({
          chain: "bsc",
          tx: ev.transactionHash,
          nonce: nonce.toString(),
          dstChainId: Number(dstChainId),
          amount: amount.toString(),
        }, "SendInitiated observed");

        // Persist
        await db("transfers").insert({
          src_chain: "bsc",
          src_chain_id: 56,
          src_nonce: nonce.toString(),
          src_tx: ev.transactionHash,
          src_block: ev.blockNumber,
          dst_chain_id: Number(dstChainId),
          sender,
          recipient: recipient,
          amount: amount.toString(),
          fee_amount: feeAmount.toString(),
          digest,
          status: "pending",
        }).onConflict(["src_chain_id", "src_nonce"]).ignore();

        // Enqueue for delivery
        await deliveryQueue.add("deliver", {
          srcChainId: 56,
          srcNonce: nonce.toString(),
          dstChainId: Number(dstChainId),
          recipient,
          amount: amount.toString(),
          digest,
        }, {
          jobId: `bsc-${nonce.toString()}`,
          attempts: 5,
          backoff: { type: "exponential", delay: 30_000 },
        });
      }

      lastBlock = safeHead;
      await db("relayer_cursor").where({ chain: "bsc" }).update({ block: lastBlock });
    } catch (e) {
      log.error({ err: e }, "BSC listener tick failed");
    }
  }, 5_000);
}

module.exports = { startBscListener };
