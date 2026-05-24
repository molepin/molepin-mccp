require("dotenv").config();

module.exports = {
  client: "pg",
  connection: process.env.DATABASE_URL || "postgres://mccp:mccp@localhost:5432/mccp",
  migrations: { directory: "./migrations" },
  pool: { min: 2, max: 10 },
};
