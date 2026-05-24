# MCCPScan (scan.molepin.com)

Next.js block explorer for MCCP cross-chain transfers.

## Stack

- **Next.js 14** (pages router) — fast iteration, server-side rendering
- **Postgres** (read-only replica of the relayer DB) — source of truth
- **SWR** — auto-revalidate every 5s on the home page
- **Redis** (optional) — cache layer for heavy aggregation queries

## Data model

Same tables as the relayer (`transfers`, `relayer_cursor`). The explorer
connects to a **read-only replica** so a slow query can't impact the
relayer's writes.

## Routes (planned)

| Route                | Purpose                                |
|----------------------|----------------------------------------|
| `/`                  | Recent transfers (auto-refresh 5s)     |
| `/tx/[id]`           | Single transfer detail                 |
| `/address/[addr]`    | Transfers sent or received by addr     |
| `/chain/[id]`        | Per-chain stats                        |
| `/api/transfers`     | JSON listing                           |
| `/api/transfer/[id]` | JSON detail                            |
| `/api/stats`         | Aggregate stats (24h volume, etc)      |

## Why a custom explorer?

LayerZeroScan exists for LayerZero traffic and Tronscan / BscScan exist for
per-chain inspection. But there's no single explorer that shows **the full
end-to-end MCCP transfer** — source lock event, fee, signature, destination
mint, all in one view. MCCPScan is that view.

This matters because MCCP transfers can fail in 3 places (source lock,
relayer signing, destination delivery) and users need to see exactly where
their funds are stuck.

See `docs/12-block-explorer-design.md` for full design.

## Run

```bash
npm install
DATABASE_URL_RO=postgres://reader:reader@localhost:5432/mccp npm run dev
```

Open http://localhost:3000.
