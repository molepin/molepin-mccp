/**
 * MCCP Relayer — Phase 1 reference
 * --------------------------------
 * Single-process Node.js service that:
 *
 *   1. Listens to SendInitiated / BurnInitiated events on EVERY MCCP chain
 *      we support (BSC, Polygon, Tron, ... future Solana / TON).
 *   2. Validates the event (confirmations, amount sanity, replay check).
 *   3. Signs (srcChainId, srcNonce, recipient, amount, dstChainId) with the
 *      relayer private key.
 *   4. Submits receiveTransfer() on the destination chain.
 *
 * Phase 1 limitations (documented honestly):
 *   - Single signer. If this key is compromised, the protocol is compromised.
 *     This is why Phase 1 is BSC <-> Tron testnet-then-mainnet ONLY, with
 *     conservative supply caps. Phase 2 moves to a Gnosis Safe multisig
 *     and adds DVN-style independent observers.
 *   - In-process queue (BullMQ + Redis). No HA. Single point of failure.
 *     Restart safety relies on the database state, not the in-memory queue.
 *   - No alerting beyond Pino logs to stdout. Pipe to your existing
 *     observability stack (Loki / Datadog / etc).
 *
 * Run:
 *   npm install
 *   npx knex migrate:latest
 *   node src/index.js
 */

require("dotenv").config();
const pino = require("pino");
const { startBscListener } = require("./chains/bsc");
const { startPolygonListener } = require("./chains/polygon");
const { startTronListener } = require("./chains/tron");
const { startWorker } = require("./worker");
const { startHealthServer } = require("./health");

const log = pino({ level: process.env.LOG_LEVEL || "info" });

async function main() {
  log.info("MCCP Relayer Phase 1 starting...");

  await startBscListener(log);
  await startPolygonListener(log);
  await startTronListener(log);

  await startWorker(log);
  await startHealthServer(log);

  log.info("MCCP Relayer up. Watching chains.");
}

main().catch((e) => {
  log.fatal({ err: e }, "Relayer crashed");
  process.exit(1);
});

// Graceful shutdown
process.on("SIGINT", () => {
  log.info("SIGINT received, shutting down...");
  process.exit(0);
});
process.on("SIGTERM", () => {
  log.info("SIGTERM received, shutting down...");
  process.exit(0);
});
