/**
 * pages/api/transfers.js
 *
 * GET /api/transfers?status=pending&limit=50&before=<id>
 *
 * Reads from the relayer DB. Read-only credentials, separate user.
 *
 * Response shape:
 * {
 *   items: [
 *     {
 *       id, srcChain, srcChainId, srcNonce, srcTx, srcBlock,
 *       dstChainId, sender, recipient, amount, feeAmount,
 *       digest, status, dstTx, deliveredAt, createdAt
 *     }
 *   ],
 *   nextCursor: <id> | null
 * }
 */
import knex from "knex";

const db = knex({
  client: "pg",
  connection: process.env.DATABASE_URL_RO || process.env.DATABASE_URL,
  pool: { min: 1, max: 5 },
});

export default async function handler(req, res) {
  try {
    const { status, limit = 50, before } = req.query;
    let q = db("transfers").orderBy("id", "desc").limit(Math.min(parseInt(limit, 10), 200));
    if (status) q = q.where({ status });
    if (before) q = q.where("id", "<", parseInt(before, 10));

    const rows = await q.select("*");
    const items = rows.map(snakeToCamel);
    const nextCursor = rows.length ? rows[rows.length - 1].id : null;
    res.setHeader("Cache-Control", "s-maxage=5, stale-while-revalidate=10");
    res.json({ items, nextCursor });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
}

function snakeToCamel(row) {
  const out = {};
  for (const [k, v] of Object.entries(row)) {
    const camel = k.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
    out[camel] = v;
  }
  return out;
}
