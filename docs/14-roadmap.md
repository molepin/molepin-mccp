# 14 — Roadmap

The build plan from current state to a production-grade, multi-chain MCCP.

## Where we are today (May 2026)

- LayerZero V2 OFT contracts deployed on BSC, Polygon, Tron mainnet (all verified).
- BSC ↔ Polygon pathway proven working via LayerZero.
- BSC ↔ Tron pathway proven non-functional via LayerZero.
- Decision made: build MCCP, starting with the Tron pathway as the proving ground.

## Phase 1 — Tron PoC (Weeks 1–6)

Goal: Replace the broken LayerZero BSC↔Tron pathway with a working MCCP-operated version.

### Week 1 — Contract design

- Write MCCP v0.1 spec.
- Adapter v2 for BSC: same lock-token logic as LayerZero OFTAdapter, but with MCCP send/deliver functions instead of LayerZero's. Inherits emergency-recover so we can move the 101 MP stuck in the current LZ Adapter.
- OFT v2 for Tron: native mint/burn with MCCP message processing.
- Deploy to BSC testnet and Tron Shasta (testnet).

### Week 2 — Relayer v0.1

- Node.js indexer + sender for BSC and Tron.
- Single-key signing (Phase 1 starts simple).
- In-memory queue + SQLite for state.
- Run against testnet contracts. Confirm BSC→Tron and Tron→BSC round-trip.

### Week 3 — Explorer v0.1

- Next.js + shadcn/ui.
- Search by messageId, address, tx hash.
- Status display, real-time WebSocket updates.
- Run locally with the testnet relayer.

### Week 4 — Mainnet deployment

- Deploy MCCP contracts to BSC and Tron mainnet.
- Audit contracts before mainnet (smaller scope = faster, cheaper audit).
- Migrate the 101 MP stuck in the LayerZero Adapter to the new Adapter via emergency-recover.

### Week 5 — Production hardening

- HSM-backed signing (AWS KMS).
- Postgres in production, Redis for cache.
- Cloudflare in front of explorer.
- Monitoring (Prometheus + Grafana), alerting (PagerDuty).

### Week 6 — Soft launch

- Internal team and selected beta users only.
- Goal: 50 round-trip transfers without incident.
- Document anything weird. Iterate.

### Phase 1 success criteria

- 100 round-trip transfers BSC↔Tron without operator intervention.
- Average delivery time <3 minutes.
- Zero stuck messages over 24 hours.
- 100% uptime on the explorer for 7 consecutive days.

## Phase 2 — Polygon + EVM expansion (Weeks 7–10)

Goal: Make MCCP cover the EVM landscape, replacing our LayerZero EVM deployments.

### Week 7 — Polygon

- Deploy MCCP OFT on Polygon mainnet.
- Add Polygon to relayer (already EVM-shaped, mostly copy-paste).
- Set up peer relationships in MCCP form (no LayerZero involvement).

### Week 8 — Multisig migration

- Add Phase 2 multisig signers.
- Transfer ownership of all MCCP contracts to 2-of-3 multisig.
- Test multisig flow with all signers.

### Week 9 — More EVM chains

- Add Arbitrum, Base, Optimism if business need exists.
- Each chain is roughly one week of work for an EVM addition (deploy + verify + relayer adapter + explorer chain config).

### Week 10 — Full LayerZero migration

- Communicate to users that MCCP is now primary for cross-chain.
- LayerZero contracts left in place as fallback for any in-flight messages.
- Update molepin.com to reference MCCP.

## Phase 3 — Solana + TON (Weeks 11–22)

Goal: Cover the non-EVM chains MolePin actually needs.

### Weeks 11–16 — Solana

Adding Solana takes substantially longer than EVM additions because it requires Rust contracts (Anchor framework) and Solana-specific tooling.

- Week 11: Spec MCCP-Solana contracts.
- Week 12-13: Write Anchor program.
- Week 14: Devnet testing, audit prep.
- Week 15: Audit + mainnet deployment.
- Week 16: Soft launch with internal users.

### Weeks 17–22 — TON

TON adds a steeper learning curve (FunC/Tact language, Actor model).

- Week 17: Hire or train TON developer if no in-house expertise.
- Week 18-20: FunC contract for MCCP OFT on TON.
- Week 21: Audit + mainnet.
- Week 22: Launch.

### Phase 3 success criteria

- MolePin users can send MOL freely between BSC, Polygon, Tron, Solana, TON.
- Latency p50 < 3 minutes for any pathway.
- Total stuck messages < 1% per month.

## Phase 4 — Progressive decentralization + protocol opening (Quarters 3+)

Goal: Reduce operator concentration, evaluate opening MCCP to third-party token issuers.

### Validator network

- Expand multisig from 3 to 5 to 7 signers.
- Recruit external validators (audit firms, established crypto operators).
- Migrate from manual multisig to a LayerZero-style DVN model with multiple independent attesters and configurable threshold.

### Protocol opening

- Decide whether to open MCCP token integration to other projects.
  - **Pro:** Revenue from fees on other tokens. Network effects.
  - **Con:** Operational burden grows quickly. Security surface expands.
- If opened, publish MCCP SDK and integration guide.
- Run a small private beta with 3-5 invited projects before public availability.

### MCCP governance

- Consider lightweight governance for fee policy changes, chain additions, security updates.
- MOL token utility expanded: MOL holders vote on protocol parameters.
- (Not creating a separate MCCP token — adds complexity, dilutes MOL.)

## Resource estimate

| Phase | Duration | Effort | External cost |
|-------|----------|--------|---------------|
| Phase 1 | 6 weeks | 1 founder full-time + 1 part-time backend dev | ~$15k (audit + infra) |
| Phase 2 | 4 weeks | Same team | ~$5k (infra scaling) |
| Phase 3 | 12 weeks | Phase 1 team + Solana dev + TON dev | ~$50k (two audits + dev contracts) |
| Phase 4 | 6+ months | Phase 1 team + external validators | Variable |

Total to a full multi-chain MCCP with progressive decentralization: ~6 months of focused work, ~$70k in external costs.

## What gets cut if timeline slips

In priority order (cut from the bottom):

1. Phase 4 protocol opening (entirely deferrable).
2. Phase 3 TON support (defer to Q4 2026 if TON isn't urgent).
3. Phase 2 additional EVM chains beyond Polygon (one chain at a time).
4. Phase 2 multisig migration (operate single-key longer with hardened HSM).

What does NOT get cut:

1. Phase 1 BSC↔Tron working.
2. The audit.
3. The block explorer.
4. The recovery of stuck 101 MP.

## Risks and how we'd respond

| Risk | Likelihood | Response |
|------|-----------|----------|
| Solana dev unavailable | Medium | Hire on contract; expensive but not blocking. |
| TON dev unavailable | High | Defer Phase 3 TON; ship Solana first. |
| Audit finds critical issue | Medium | Standard. Fix, re-audit, push timeline 2-4 weeks. |
| MolePin volume doesn't justify Phase 3 | Possible | Run Phase 1+2 only; revisit Phase 3 when volume warrants. |
| LayerZero unblocks Tron pathway | Medium | Continue building MCCP. The lesson of this trail is that protocol dependence is a strategic risk. |

## What success looks like at 12 months

- MCCP operates BSC ↔ Polygon ↔ Tron ↔ Solana ↔ TON with single-team operation but multisig signing.
- scan.molepin.com is the canonical place to track MOL cross-chain activity.
- 50,000+ cross-chain transfers processed cumulatively.
- Zero loss-of-funds incidents.
- Total fees collected reach operational breakeven.
- MolePin team has the option (not obligation) to open MCCP to third parties.

---

**Previous:** [`13-security-model.md`](13-security-model.md)  
**Next:** [`A1-contract-addresses.md`](A1-contract-addresses.md)
