# MCCP Relayer (Phase 1)

Reference implementation of the MolePin Cross-Chain Protocol relayer.
**This is Phase 1 — single-signer, single-process, single point of failure.**
Documented honestly so you know exactly what you're running.

## Architecture

```
              ┌─────────────────────────────────────────┐
              │            MCCP Relayer                 │
              │                                         │
   BSC ──────►│  src/chains/bsc.js     ───┐             │
              │                            │            │
   Polygon ──►│  src/chains/polygon.js ───┼──► BullMQ ──┼──► src/worker.js ──► sign + submit
              │                            │            │
   Tron ─────►│  src/chains/tron.js    ───┘             │
              │                                         │
              │  Postgres (transfers, cursors)          │
              │  Redis    (queue)                       │
              │  Express  (/health, /metrics)           │
              └─────────────────────────────────────────┘
```

## Run

```bash
npm install
cp .env.example .env  # then edit
docker compose up -d  # starts postgres + redis (compose file in this repo root)
npx knex migrate:latest
npm start
```

## Phase 1 limitations (read before running on mainnet)

1. **Single signer.** Compromise of `RELAYER_PRIVATE_KEY` = compromise of the
   bridge. Keep it on an HSM (AWS KMS / Fireblocks / GCP HSM). Phase 2 fixes
   this with a Gnosis Safe.
2. **Single process.** No HA. If the box dies, transfers stop. Restart
   resumes from DB cursor.
3. **Trust the operator.** Source-chain finality + destination-chain sig
   verification are the only checks. If you operate this bridge, users trust
   you not to mint without a matching lock.
4. **No fraud-proof window.** Phase 3 adds optimistic challenges.
5. **Naive replay protection.** `(srcChainId, srcNonce)` in `processed` map.
   Good enough but doesn't survive a chain rollback that re-emits an old
   event with a different recipient. Mitigation: use finalized blocks only.

## Observability

- `GET /health` — 200 OK if all chain cursors advanced in ≤5 min
- `GET /metrics` — Prometheus text format (pending/delivered/failed counters)

Pipe Pino JSON logs to your logging stack.

## Production checklist

- [ ] Relayer key on HSM, not in env
- [ ] DB backups every 15 min
- [ ] Redis persistence enabled (AOF or RDB)
- [ ] Per-chain RPC failover (≥3 endpoints per chain)
- [ ] Daily reconciliation: locked supply on BSC adapter == sum of supplies
      on remote MCCPToken instances
- [ ] Alerting on any reconciliation drift > 0
- [ ] Per-chain max-amount cap enforced before signing (Phase 1 should not
      sign a transfer > $50k until Phase 2 launches)
