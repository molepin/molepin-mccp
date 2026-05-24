# 09 — Why no single protocol fits

This document is short but important. It states the market gap that justifies building MCCP.

## The requirement

A custom token issuer (us, MolePin) wants production-grade cross-chain functionality covering **Tron + Solana + TON + major EVM chains**, with a custom token (not USDT/USDC), and reasonable fees.

## The 2026 market reality

After surveying the field (see [`07-protocol-comparison.md`](07-protocol-comparison.md)):

```
LayerZero V2 OFT
  ✅ EVM
  ✅ Solana
  ⚠️  Tron (broken for new OApps at our scale)
  ✅ TON (proven by Ethena)

Wormhole NTT
  ✅ EVM
  ✅ Solana
  ✅ Tron
  ❌ TON

Chainlink CCIP CCT
  ✅ EVM
  ✅ Solana
  ❌ Tron
  ⚠️  TON (testnet only)

deBridge
  ✅ EVM
  ✅ Solana
  ✅ Tron
  ❌ TON

Defiway
  N/A — closed list, no custom token integration

Stargate
  Built on LayerZero, inherits Tron problem for new OApps
```

**No single protocol checks all four boxes.**

## Why this gap exists

This is not laziness or oversight. The protocols are responding to economic incentives:

- **TON** is a fundamentally different VM (Actor model, FunC/Tact language). Adding TON requires a separate engineering investment that only pays off if there's TON-bound user value.
- **Tron** is EVM-compatible but with its own gas semantics, signing conventions, and DVN/oracle economics that don't generalize well from Ethereum.
- **Solana** is yet another VM (SVM, Rust). Each protocol that adds Solana support is essentially building a second, parallel implementation.

A protocol team budgets for these chains based on expected fee revenue. If your token doesn't yet generate enough volume, you are not in the budget — even if the protocol "supports" the chain in their docs.

The result is a market where:

- Large projects (Ethena, USDT0, PYUSD) get all chains because they bring volume.
- Small projects (us, MolePin) get whichever subset the protocol can justify.

## The bootstrapping problem

This creates a chicken-and-egg situation for any new token aiming for Tron + Solana + TON:

```
We need cross-chain on those chains → to grow user base
We need that user base → for protocols to prioritize us
Protocols prioritize us → only after we're already large
```

Three resolutions exist:

1. **Wait.** Launch on whatever subset works (EVM only), grow large, then come back for Tron/TON. Multi-year timeline. Loses the markets we're targeting.

2. **Buy priority.** Pay LayerZero or another protocol for explicit pathway operations. We have no evidence this is offered as a productized service; would require business negotiation.

3. **Build our own.** Run the relayer ourselves, on the chains we need, on our timeline. Self-custody of operational priority.

We chose #3. Not because we want to compete with LayerZero — they're better at general-purpose interop than we will ever be — but because we want MolePin to have working Tron/TON support **now**, and the only path that delivers "now" is building it ourselves.

## The market signal

LayerZero handles 1.2M+ messages per day. Of those, the long tail of small projects is dramatically underserved on the chains that matter least to LayerZero's revenue.

This is the niche MCCP fills initially:

```
Phase 1: MolePin's own cross-chain (BSC ↔ Polygon ↔ Tron)
Phase 2: Add Solana, TON
Phase 3: Potentially open MCCP to other token issuers facing the same gap
```

Phase 3 would put MCCP in direct competition with LayerZero, but only in the segment that LayerZero doesn't currently serve well: small-and-mid-size projects who need real Tron/TON support today.

## Why this isn't crazy

LayerZero itself started as a small protocol claiming to do something the incumbents (Cosmos IBC, Polkadot XCM, native bridges) already did. It won by being faster, simpler, cheaper for the specific segment it targeted.

MCCP's segment is much smaller: a specific underserved tier of projects, not the whole market. We don't need to capture LayerZero's 75% share. Capturing 1% of cross-chain message volume — at our own fee schedule — would be a meaningful business.

That's the long-term frame. The short-term reality is simpler: **MolePin needs cross-chain that actually works on Tron and TON. Today. The fastest path is to build it ourselves.**

---

**Previous:** [`08-fee-model-comparison.md`](08-fee-model-comparison.md)  
**Next:** [`10-mccp-architecture.md`](10-mccp-architecture.md)
