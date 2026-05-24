/**
 * src/db.js - Postgres connection via Knex.
 */
const knex = require("knex");

const db = knex({
  client: "pg",
  connection: process.env.DATABASE_URL || "postgres://mccp:mccp@localhost:5432/mccp",
  pool: { min: 2, max: 10 },
});

module.exports = { db };
