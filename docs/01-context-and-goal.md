# 01 — Context and goal

## The starting point

MolePin (MOL) is a multichain utility token. The project owns `molepin.com` and operates within a broader payment-services and crypto-business portfolio led by a single founder-CTO.

The token had already been deployed to BSC, and the contracts had been verified on BscScan. The strategic next step was to add cross-chain functionality so that holders could move MOL between major chains without manual bridge management.

## The chain priority

Four chains were considered essential for the token's positioning:

1. **BSC** — primary chain. Holds the main token supply.
2. **Polygon** — secondary EVM chain. Low fees, broad wallet support.
3. **Tron** — non-negotiable. Tron carries the largest USDT issuance globally and dominates retail crypto activity in several markets the project targets.
4. **TON** — non-negotiable. Telegram integration potential is unique and cannot be replaced by any EVM chain.

Solana was considered a strong "phase 2" target but not part of the initial deployment.

## The protocol choice — why LayerZero V2

LayerZero V2 was chosen as the cross-chain layer for three concrete reasons:

1. **The OFT (Omnichain Fungible Token) standard** is the most mature design pattern for cross-chain tokens. It avoids the wrapped-asset model and its accounting overhead.

2. **Stated chain coverage** at the time of decision included BSC, Polygon, Tron, TON, Solana, and 100+ other chains. This single-protocol coverage was the deciding factor over Wormhole NTT (no TON) and Chainlink CCIP CCT (no Tron).

3. **Market evidence.** LayerZero held roughly 75% of cross-chain message volume in 2025-2026 and powered Ethena's USDe, Tether's USDT0, PayPal's PYUSD, and hundreds of other tokens. The protocol had clearly graduated from "promising" to "default."

The deployment plan was straightforward:

```
BSC (Adapter, lock/unlock)
  ↕
  ├─ Polygon OFT (mint/burn)
  ├─ Tron OFT (mint/burn)
  └─ (later) TON, Solana
```

A full mesh of peer relationships would be configured so any chain could send to any other chain.

## What we expected

A clean, documented LayerZero V2 deployment:

- Adapter on BSC, OFTs on Polygon and Tron, peer relationships set in both directions.
- Per-pathway DVN (Decentralized Verifier Network) configuration using LayerZero Labs' default DVN.
- First transfer in each direction confirmed on LayerZeroScan within a few minutes.
- Total cost per transfer in the $0.30–$1.00 range based on LayerZero's published fee data.

We had ~$30 set aside for total deployment costs across all three chains.

## What actually happened

- BSC ↔ Polygon worked exactly as expected. 58-second delivery, $0.42 total cost.
- BSC ↔ Tron did not deliver after 5+ hours. Two separate transfers attempted, both stuck INFLIGHT.
- Polygon → Tron quoted 128 MATIC (~$46) for the same payload that costs $0.42 BSC → Polygon — a 760× premium.

That gap between "expected" and "actual" became the rest of this trail.

The remaining docs explain, in chronological order, how we isolated the cause, what we learned about the broader market, and why the decision to build a self-operated protocol (MCCP) emerged as the most realistic path forward.

---

**Next:** [`02-deployment-walkthrough.md`](02-deployment-walkthrough.md)
