# 07 — Protocol comparison

After the LayerZero pathway failure for Tron, we did a serious survey of alternatives. This is the resulting comparison matrix, with our notes on each protocol's relevance to a custom token issuer targeting Tron + Solana + TON.

## The non-negotiable requirements

For MolePin specifically:

1. **Custom token integration** — protocol must let a token issuer add their own token, not just bridge USDT/USDC.
2. **Tron support** — production-ready, not "stated in docs."
3. **Solana support** — same.
4. **TON support** — same.
5. **EVM support** — table stakes.

## The matrix

| Protocol | Custom token | EVM | Solana | Tron | TON | Notes |
|----------|--------------|-----|--------|------|-----|-------|
| **LayerZero V2 OFT** | ✅ | ✅ | ✅ | ⚠️ stuck for new OApps | ✅ Ethena live | Best stated coverage, but our test failed on Tron |
| **Wormhole NTT** | ✅ | ✅ | ✅ | ✅ | ❌ | TON is the dealbreaker |
| **Chainlink CCIP CCT** | ✅ | ✅ | ✅ | ❌ | ⚠️ testnet only | Two dealbreakers |
| **Stargate** | ⚠️ (LZ-based) | ✅ | ✅ | ✅ | ✅ | App layer on top of LayerZero — inherits same Tron problem |
| **Defiway** | ❌ (closed list) | ✅ | ✅ | ✅ | ✅ | Only supports ETH/USDT/USDC/USD1/BTC; no custom token integration |
| **deBridge** | ✅ | ✅ | ✅ | ✅ | ❌ | TON dealbreaker |
| **Axelar** | ✅ | ✅ | partial | ❌ | ❌ | Two dealbreakers |
| **Hyperlane** | ✅ | ✅ | ✅ | ❌ | ❌ | Two dealbreakers |
| **Self-operated relayer** | ✅ | ✅ | ✅ | ✅ | ✅ | Build it ourselves; full control |

## Per-protocol analysis

### LayerZero V2 OFT — the incumbent

**Why it would win:** Single protocol, 100+ chains, best-in-class DX, dominant market share, Ethena/Tether/PayPal proven adopters, fixed messaging fee model that wins on large transfers.

**Why it didn't:** The Tron pathway is operationally broken for our scale. Documented in detail in [`04-the-tron-failure.md`](04-the-tron-failure.md). Without Tron, the value proposition collapses for our specific business.

### Wormhole NTT — the runner-up

**Why considered:** Solid Solana support, Native Token Transfer standard avoids wrapped-asset accounting, Guardian network gives a different security model than DVN.

**Why ruled out:** Wormhole's published supported networks list does not include TON. Confirmed via direct fetch of `wormhole.com/docs/products/reference/supported-networks/`. Tron is supported but TON is the dealbreaker for our business.

Wormhole also has a history of high-profile exploits ($325M in 2022, $1.4B USDC bridge freeze in April 2025). For a custom-token integrator, the operational track record is mixed.

### Chainlink CCIP / CCT — the institutional choice

**Why considered:** Strongest institutional positioning, conservative security model, growing CCT (Cross-Chain Token) standard.

**Why ruled out:** No Tron mainnet support. TON only on testnet. Both dealbreakers for us.

CCIP would be the obvious choice if MolePin were targeting traditional finance integration first, but the chain coverage doesn't match our user base.

### Stargate — LayerZero on rails

**Why considered:** Pre-built liquidity pools across all major chains, lowest user-facing complexity, supports Tron and TON for USDT.

**Why ruled out:** Stargate is built on LayerZero. Custom token integration goes through LayerZero OFT under the hood, which means the same Tron pathway problem applies. Stargate would let our users bridge stablecoins from Tron to BSC, but it wouldn't help MOL flow across chains.

### Defiway — the surprise candidate, then disappointment

**Why considered:** Defiway's homepage and blog posts list Tron, TON, Solana, and 10+ EVM chains. The Defiway blog even ranks Defiway as the top choice for Tron-related cross-chain transfers in 2026.

**Why ruled out:** Defiway is a **closed list**. From the homepage:

> "Currently we support only leading cryptocurrencies, such as ETH, USDT, USDC, USD1, BTC."

There is no SDK, no token-registration API, no contract integration path for custom tokens. Defiway is a consumer service, not a developer protocol. A token issuer cannot ship MOL on Defiway by integration; they would have to negotiate a business partnership, and the protocol may simply decline.

Important distinction:

- **Consumer bridges (Defiway, deBridge UI, etc.)**: users move existing supported tokens across chains.
- **Developer protocols (LayerZero, Wormhole, CCIP)**: token issuers integrate their own tokens.

We need the second kind. Defiway is the first kind.

### deBridge — close, but TON

**Why considered:** Strong Solana support, custom token integration available, deBridge points/incentive model adds user pull.

**Why ruled out:** No TON support. Otherwise this would have been a serious candidate.

### Axelar, Hyperlane — completeness checks

Both protocols are technically interesting but neither covers our required chain set. Listed for completeness only.

### Self-operated relayer — the emergent answer

**Why considered:** All other paths had at least one dealbreaker.

**Why it works:**

1. **Custom token integration** is automatic — we own the contracts.
2. **Chain support** is whatever we build for. We can add EVM, Tron, Solana, TON one by one, each on our own timeline.
3. **Operational reliability** is fully under our control — no third-party DVN deprioritization.
4. **Fee model** is whatever we decide, not what a protocol charges us.
5. **Block explorer** is something we host, not something we wait for a protocol to support.

**Why it's hard:**

1. Security. A single relayer key is a single point of failure. Multisig and progressive decentralization are necessary.
2. Operational maturity. We need 24/7 monitoring, alerting, runbooks.
3. Trust. Users will reasonably ask why they should trust us over LayerZero.

**Why we believe it's the right answer:**

The trust question has a concrete answer: **an open block explorer with verifiable on-chain events**. That's what makes LayerZero trustworthy — not the existence of DVNs in the abstract, but the ability for anyone to see every message, every verification, every delivery on LayerZeroScan. We can build the same transparency layer (`scan.molepin.com`) with the same auditability properties.

Once the explorer is open and the contracts are verified, the practical security difference between "Decentralized Verifier Network with 1 DVN that doesn't process" and "single Relayer that actually processes" is in our favor — because actually processing is what users care about.

## The decision

```
For MolePin's actual needs:

Path A: LayerZero only (current)
  ✅ EVM ↔ EVM works
  ❌ EVM ↔ Tron stuck
  ⚠️  TON unproven at our scale
  → Insufficient for product

Path B: Wormhole NTT for Tron + Solana, LayerZero for EVM/TON
  ⚠️  Two protocols, two integrations, two security models
  ❌ TON still not supported by Wormhole
  → Insufficient

Path C: Hybrid — LayerZero for what works, self-operated relayer for Tron
  ⚠️  Two systems to operate
  ✅ Tron works
  ✅ TON works via LayerZero (Ethena proven)
  → Workable but split brand

Path D: Self-operated MCCP for everything
  ✅ Full control
  ✅ All four chains addressable on our timeline
  ✅ Single brand, single explorer, single fee policy
  ⚠️  Build cost, ops cost, security responsibility
  → Best long-term fit
```

We choose **Path D as the long-term direction** and **Path C as the bridge during build-out**.

The next docs cover the MCCP architecture, fee policy, explorer design, and security model.

---

**Previous:** [`06-evidence-and-data.md`](06-evidence-and-data.md)  
**Next:** [`08-fee-model-comparison.md`](08-fee-model-comparison.md)
