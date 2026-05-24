/**
 * src/health.js - liveness + cursor-lag observability.
 *
 * GET /health   -> 200 OK if all chain cursors advanced in last 5 minutes
 * GET /metrics  -> plain text Prometheus-format metrics
 */
const express = require("express");
const { db } = require("./db");

async function startHealthServer(log) {
  const app = express();
  const PORT = parseInt(process.env.HEALTH_PORT || "9090", 10);

  app.get("/health", async (req, res) => {
    try {
      const cursors = await db("relayer_cursor").select("*");
      const now = Date.now();
      const lag = cursors.map(c => ({
        chain: c.chain,
        block: c.block,
        ageSec: c.updated_at ? Math.floor((now - new Date(c.updated_at).getTime()) / 1000) : -1,
      }));
      const stale = lag.filter(l => l.ageSec > 300);
      if (stale.length) {
        res.status(503).json({ status: "stale", lag });
      } else {
        res.json({ status: "ok", lag });
      }
    } catch (e) {
      log.error({ err: e }, "Health check failed");
      res.status(500).json({ status: "error", message: e.message });
    }
  });

  app.get("/metrics", async (req, res) => {
    try {
      const pending = await db("transfers").where({ status: "pending" }).count("* as c").first();
      const delivered = await db("transfers").where({ status: "delivered" }).count("* as c").first();
      const failed = await db("transfers").where({ status: "failed" }).count("* as c").first();
      const lines = [
        `mccp_transfers_pending ${pending.c}`,
        `mccp_transfers_delivered ${delivered.c}`,
        `mccp_transfers_failed ${failed.c}`,
      ];
      res.type("text/plain").send(lines.join("\n") + "\n");
    } catch (e) {
      res.status(500).send(`# error ${e.message}\n`);
    }
  });

  app.listen(PORT, () => {
    log.info({ port: PORT }, "Health server listening");
  });
}

module.exports = { startHealthServer };
