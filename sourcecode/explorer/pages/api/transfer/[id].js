/**
 * pages/api/transfer/[id].js
 *
 * GET /api/transfer/0xabc...      -> lookup by digest, src_tx, or dst_tx
 * GET /api/transfer/56-1234       -> lookup by srcChainId-srcNonce
 */
import knex from "knex";

const db = knex({
  client: "pg",
  connection: process.env.DATABASE_URL_RO || process.env.DATABASE_URL,
  pool: { min: 1, max: 5 },
});

export default async function handler(req, res) {
  try {
    const { id } = req.query;
    let row;

    if (id.includes("-")) {
      // chainId-nonce form
      const [chainId, nonce] = id.split("-");
      row = await db("transfers")
        .where({ src_chain_id: parseInt(chainId, 10), src_nonce: nonce })
        .first();
    } else if (id.startsWith("0x") && id.length === 66) {
      // 32-byte hash: try digest first, then src_tx, then dst_tx
      row = await db("transfers").where({ digest: id }).first();
      if (!row) row = await db("transfers").where({ src_tx: id }).first();
      if (!row) row = await db("transfers").where({ dst_tx: id }).first();
    }

    if (!row) {
      res.status(404).json({ error: "Not found" });
      return;
    }

    const camel = {};
    for (const [k, v] of Object.entries(row)) {
      camel[k.replace(/_([a-z])/g, (_, c) => c.toUpperCase())] = v;
    }
    res.json(camel);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
}
