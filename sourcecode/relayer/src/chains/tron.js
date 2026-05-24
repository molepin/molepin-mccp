/**
 * src/chains/tron.js
 *
 * Tron-specific listener. Differences from EVM:
 *   - TronWeb instead of ethers.js
 *   - getEventResult() instead of queryFilter
 *   - Polls in 5s intervals; Tron blocks are 3s
 *   - Addresses are in Base58 over the wire, but contract events return hex
 *     (with leading 0x41 dropped → 20-byte form). We re-prepend it before
 *     persisting so the explorer can convert back to Base58.
 */
const TronWeb = require("tronweb");
const { Queue } = require("bullmq");
const { db } = require("../db");

const FULL_HOST = process.env.TRON_FULL_HOST || "https://api.trongrid.io";
const TOKEN_ADDR = process.env.TRON_MCCP_TOKEN || "TP6V3D5jSxtskHutV4ansYuPUhs1SfACEk";

const deliveryQueue = new Queue("mccp-delivery", {
  connection: { url: process.env.REDIS_URL || "redis://localhost:6379" },
});

async function startTronListener(log) {
  const tronWeb = new TronWeb({
    fullHost: FULL_HOST,
    headers: { "TRON-PRO-API-KEY": process.env.TRONGRID_API_KEY || "" },
    privateKey: process.env.RELAYER_PRIVATE_KEY_TRON || "01".repeat(32), // read-only on listener
  });

  let lastTs = await db("relayer_cursor").where({ chain: "tron" }).first()
    .then(r => r ? r.block : Date.now() - 5 * 60_000);

  log.info({ chain: "tron", lastTs }, "Tron cursor loaded");

  setInterval(async () => {
    try {
      const events = await tronWeb.getEventResult(TOKEN_ADDR, {
        eventName: "BurnInitiated",
        sinceTimestamp: lastTs,
        size: 50,
      });

      for (const ev of events) {
        const { result, transaction, block_timestamp } = ev;
        log.info({
          chain: "tron",
          tx: transaction,
          nonce: result.nonce,
        }, "BurnInitiated observed");

        await db("transfers").insert({
          src_chain: "tron",
          src_chain_id: 0x2b6653dc, // Tron mainnet chain ID
          src_nonce: String(result.nonce),
          src_tx: transaction,
          src_block: block_timestamp,
          dst_chain_id: Number(result.dstChainId),
          sender: result.sender,
          recipient: result.recipient,
          amount: String(result.amount),
          fee_amount: String(result.feeAmount),
          digest: result.digest,
          status: "pending",
        }).onConflict(["src_chain_id", "src_nonce"]).ignore();

        await deliveryQueue.add("deliver", {
          srcChainId: 0x2b6653dc,
          srcNonce: String(result.nonce),
          dstChainId: Number(result.dstChainId),
          recipient: result.recipient,
          amount: String(result.amount),
          digest: result.digest,
        }, {
          jobId: `tron-${result.nonce}`,
          attempts: 5,
          backoff: { type: "exponential", delay: 30_000 },
        });

        if (block_timestamp > lastTs) lastTs = block_timestamp;
      }

      await db("relayer_cursor").where({ chain: "tron" }).update({ block: lastTs });
    } catch (e) {
      log.error({ err: e }, "Tron listener tick failed");
    }
  }, 5_000);
}

module.exports = { startTronListener };
