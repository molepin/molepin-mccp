# 12 — Block explorer design

`scan.molepin.com` — the user-facing component of MCCP that makes the protocol trustworthy.

## Why an explorer matters more than DVNs

A user evaluating "should I trust this cross-chain protocol?" is not actually evaluating cryptographic decentralization. They are evaluating: **can I see what happened to my money?**

LayerZeroScan answers that question well. That is the reason LayerZero is trusted in practice, more than any DVN architecture in principle.

If we provide the same transparency layer, with the same auditability properties, the trust question is solved — even with a single relayer, because the relayer's actions are visible on the explorer in real time, anchored to verifiable on-chain events.

## What scan.molepin.com must do

### For end users

- **Search by message ID.** Most common path: a user just made a transfer, has the message ID, wants to see status.
- **Search by wallet address.** Show all cross-chain activity for an address.
- **Search by transaction hash.** Either source or destination tx hash should resolve to the cross-chain message.
- **Status display.** Clear states: PENDING → VERIFIED → ATTESTED → DELIVERED, or FAILED at any step.
- **Per-chain tx links.** One click to BscScan, Polygonscan, Tronscan for the actual on-chain transactions.
- **Time tracking.** Display elapsed time at each stage so users know what "normal" looks like.

### For developers / auditors

- **Public API.** REST endpoints for programmatic access.
- **WebSocket feed.** Subscribe to live message events.
- **Bulk export.** Download all messages in a date range as CSV/JSON.
- **Verification widget.** Embed cross-chain message status in third-party UIs.

### For operations

- **Internal dashboard.** Relayer health, queue depth, attestation latency, gas costs per pathway.
- **Alerting.** PagerDuty integration for stuck messages, failed verifications, relayer downtime.
- **Reconciliation reports.** Daily report comparing on-chain events vs database state.

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                  User browsers / clients                 │
└────────────┬────────────────────────────────────────────┘
             │
             ↓
┌─────────────────────────────────────────────────────────┐
│       Cloudflare (CDN + DDoS protection)                 │
│       - Static assets cached at edge                    │
│       - WebSocket pass-through                          │
└────────────┬────────────────────────────────────────────┘
             │
             ↓
┌─────────────────────────────────────────────────────────┐
│       Nginx Load Balancer                                │
│       - Round-robin to N web nodes                      │
│       - Health checks                                   │
└────────────┬────────────────────────────────────────────┘
             │
   ┌─────────┼─────────┬─────────┐
   ↓         ↓         ↓         ↓
┌──────┐  ┌──────┐  ┌──────┐  ┌──────┐
│Web 1 │  │Web 2 │  │Web 3 │  │Web N │      Stateless
│      │  │      │  │      │  │      │      Next.js + WS
│Next  │  │Next  │  │Next  │  │Next  │      Horizontally
│ +WS  │  │ +WS  │  │ +WS  │  │ +WS  │      scalable
└──┬───┘  └──┬───┘  └──┬───┘  └──┬───┘
   │         │         │         │
   └─────────┴────┬────┴─────────┘
                  ↓
┌─────────────────────────────────────────────────────────┐
│       Redis (pub/sub + cache)                            │
│       - WebSocket message broadcast                     │
│       - Hot-path API response cache                     │
└────────────┬────────────────────────────────────────────┘
             │
             ↓
┌─────────────────────────────────────────────────────────┐
│       PostgreSQL                                         │
│       - Primary (writes from relayer)                   │
│       - N read replicas (web nodes)                     │
│       - Partitioned by month for performance            │
└─────────────────────────────────────────────────────────┘
             ↑
             │ writes
             │
┌─────────────────────────────────────────────────────────┐
│       MCCP Relayer                                       │
│       (see docs/10-mccp-architecture.md)                │
└─────────────────────────────────────────────────────────┘
```

## Open-source foundation

We don't need to write a block explorer from scratch. Two viable starting points:

### Option A — Adapt Blockscout

[Blockscout](https://github.com/blockscout/blockscout) is the open-source explorer that powers many EVM chain explorers. It's mature, has good architecture, but is single-chain by design. For MCCP we need cross-chain message tracking, which is a different primitive.

**Approach:** Fork Blockscout's UI components (especially address pages, tx pages) and graft on top of our own backend that indexes the cross-chain message log instead of single-chain transactions. Best for teams that want to inherit Blockscout's UX patterns.

### Option B — Build a focused app

Cross-chain messages are a smaller, simpler data model than full EVM transactions. A focused Next.js + Postgres app, perhaps ~3,000 LOC, can deliver everything we need without inheriting Blockscout's complexity.

**Approach:** Greenfield Next.js with shadcn/ui components, WebSocket via Socket.IO, REST API via Next.js API routes, PostgreSQL via Drizzle ORM. Easier to maintain, faster to ship.

For Phase 1 we recommend **Option B**. For Phase 3+, if we open MCCP to other projects, we might revisit Option A for the richer feature set.

## Data model (PostgreSQL)

The core table:

```sql
CREATE TABLE mccp_messages (
    message_id      BYTEA PRIMARY KEY,
    src_chain_id    INTEGER NOT NULL,
    dst_chain_id    INTEGER NOT NULL,
    sender          TEXT NOT NULL,
    recipient       TEXT NOT NULL,
    amount          NUMERIC(78) NOT NULL,     -- big enough for uint256
    nonce           BIGINT NOT NULL,
    src_tx_hash     TEXT,
    src_block       BIGINT,
    src_timestamp   TIMESTAMPTZ,
    dst_tx_hash     TEXT,
    dst_block       BIGINT,
    dst_timestamp   TIMESTAMPTZ,
    fee_paid        NUMERIC(78),
    status          TEXT NOT NULL,            -- PENDING / VERIFIED / ATTESTED / DELIVERED / FAILED
    status_updated  TIMESTAMPTZ NOT NULL,
    payload         BYTEA,
    error_reason    TEXT,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_msgs_sender ON mccp_messages (sender);
CREATE INDEX idx_msgs_recipient ON mccp_messages (recipient);
CREATE INDEX idx_msgs_status ON mccp_messages (status);
CREATE INDEX idx_msgs_created ON mccp_messages (created_at DESC);

-- Partition by month for performance at scale
CREATE INDEX idx_msgs_src_chain_created ON mccp_messages (src_chain_id, created_at DESC);
```

Supporting tables: `mccp_chains` (chain metadata), `mccp_relayers` (relayer set), `mccp_attestations` (multisig attestations), `mccp_fee_history` (rate changes over time for transparency).

## API endpoints

```
GET /api/message/:messageId
GET /api/messages?wallet=0x...&status=...&limit=20
GET /api/messages/recent
GET /api/stats/today
GET /api/stats/daily?days=30
GET /api/chains
GET /api/fee-quote?src=1&dst=3&amount=1000
WS  /ws/messages              # subscribe to live feed
WS  /ws/messages/:messageId   # subscribe to single message updates
```

## WebSocket flow

When a message changes state, the relayer writes to Postgres and publishes to Redis. Web nodes subscribe to Redis and re-broadcast over WebSocket to clients listening.

```javascript
// Server side
const message = await db.updateMessageStatus(messageId, 'DELIVERED');
await redis.publish('messages:updates', JSON.stringify(message));

// Web node
redis.subscribe('messages:updates', (raw) => {
  const msg = JSON.parse(raw);
  io.to(`msg:${msg.message_id}`).emit('messageUpdated', msg);
  io.emit('newMessage', msg);  // global feed
});

// Client side
socket.on('messageUpdated', (msg) => {
  updateStatusUI(msg);
});
```

## Why WebSocket vs polling

Cross-chain messages are events, not periodic state. A user watching their transfer wants the page to update the moment something happens, not on a 10-second poll. WebSocket cuts perceived latency dramatically and reduces backend load (fewer HTTP requests).

## Traffic and scaling expectations

Realistic projection for MCCP, first year:

```
Year 1, Month 1-3:    10-100 messages/day
Year 1, Month 4-12:   100-1,000 messages/day
Year 2:               1,000-10,000 messages/day
```

Peak concurrent users on scan.molepin.com unlikely to exceed 1,000 simultaneous in year 1.

Single Postgres primary, 2-3 web nodes behind Nginx, single Redis. Total monthly infra cost: ~$300.

The architecture above is over-spec for year 1 deliberately. We want headroom and we want the design to scale to year 3 without re-architecting.

## What makes scan.molepin.com defensible

Three properties:

1. **Open data.** Anyone can read everything. The whole point.
2. **Verifiable by anyone.** Every claim on scan.molepin.com corresponds to an on-chain event that can be independently verified.
3. **Source-available.** The scan codebase is published to GitHub under MIT. Anyone can audit how state transitions are computed.

This is what makes a self-operated protocol trustworthy. Not the absence of a single relayer; the impossibility of the single relayer hiding what it does.

---

**Previous:** [`11-fee-policy.md`](11-fee-policy.md)  
**Next:** [`13-security-model.md`](13-security-model.md)
