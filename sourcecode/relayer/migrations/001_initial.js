/**
 * 001_initial.js — initial relayer schema.
 *
 * Tables:
 *   - relayer_cursor: per-chain last-processed block / timestamp
 *   - transfers:      cross-chain transfer record (one row per srcChainId + srcNonce)
 */
exports.up = async function (knex) {
  await knex.schema.createTable("relayer_cursor", (t) => {
    t.string("chain").primary();
    t.bigInteger("block").notNullable();
    t.timestamp("updated_at").defaultTo(knex.fn.now());
  });

  await knex.schema.createTable("transfers", (t) => {
    t.bigIncrements("id").primary();
    t.string("src_chain", 16).notNullable();
    t.bigInteger("src_chain_id").notNullable();
    t.string("src_nonce").notNullable();
    t.string("src_tx").notNullable();
    t.bigInteger("src_block").notNullable();
    t.bigInteger("dst_chain_id").notNullable();
    t.string("sender").notNullable();
    t.string("recipient").notNullable();
    t.string("amount").notNullable();        // store as string to avoid bigint precision loss
    t.string("fee_amount").notNullable();
    t.string("digest").notNullable();
    t.string("status", 16).notNullable().defaultTo("pending");
    t.string("dst_tx").nullable();
    t.timestamp("delivered_at").nullable();
    t.timestamp("created_at").defaultTo(knex.fn.now());

    t.unique(["src_chain_id", "src_nonce"], { indexName: "uq_src_nonce" });
    t.index(["status"]);
    t.index(["recipient"]);
    t.index(["sender"]);
    t.index(["dst_chain_id"]);
  });
};

exports.down = async function (knex) {
  await knex.schema.dropTableIfExists("transfers");
  await knex.schema.dropTableIfExists("relayer_cursor");
};
