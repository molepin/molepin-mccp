# 08 — Fee model comparison

The protocol you pick determines what your users pay. This document presents the actual fee data across protocols at concrete transfer sizes.

## Two fundamentally different fee models

### Fixed messaging fee (LayerZero, Hyperlane, CCTP)

You pay roughly the same regardless of transfer size, because the bridge is paying for **a message**, not for the value moved.

```
Move $10:    $0.42
Move $1k:    $0.42
Move $100k:  $0.42
Move $1M:    $0.42
```

For a $1M transfer, the bridge cost is 0.000042%. For a $10 transfer, it's 4.2%.

### Percentage fee (Stargate, Hop, Synapse, Defiway)

You pay a percentage of the value moved.

```
Defiway (0.2%):
  Move $10:    $0.02
  Move $1k:    $2.00
  Move $100k:  $200.00
  Move $1M:    $2,000.00
```

For a $10 transfer, the bridge cost is 0.2%. For a $1M transfer, it's also 0.2%. Linear.

## Side by side — real numbers

Same week, same chains (Base → Arbitrum USDC), sampled May 2026:

| Transfer size | LayerZero OFT | Stargate (0.04%) | Synapse (0.1%) | Defiway (0.2%) |
|---------------|---------------|------------------|----------------|----------------|
| $10 | $0.42 | $0.004 + gas | $0.01 + gas | $0.02 |
| $100 | $0.42 | $0.04 + gas | $0.10 + gas | $0.20 |
| $1,000 | $0.42 | $0.40 + gas | $1.00 + gas | $2.00 |
| $10,000 | $0.42 | $4.00 + gas | $10.00 + gas | $20.00 |
| $100,000 | $0.42 | $40.00 + gas | $100.00 + gas | $200.00 |
| $1,000,000 | $0.42 | $400.00 + gas | $1,000.00 + gas | $2,000.00 |

## The break-even point

LayerZero vs Defiway crosses at $210:

```
At $210:
  LayerZero: $0.42
  Defiway:   $210 × 0.002 = $0.42

Below $210 → Defiway cheaper
Above $210 → LayerZero cheaper (rapidly)
```

For a project whose users transfer >$210 on average, LayerZero is dramatically cheaper. For tiny micropayments, percentage bridges win.

## Why this is a strategic question, not a technical one

Picking a fee model means picking a user segment.

| If your users move… | Cheapest option | Worst option |
|---------------------|-----------------|--------------|
| $1–$100 (micropayments) | Defiway / Synapse | LayerZero |
| $100–$1,000 (retail) | Stargate | Defiway |
| $1,000–$100,000 (active traders) | LayerZero / CCTP | Synapse |
| $100,000+ (institutional) | LayerZero / CCTP | Defiway |

For MolePin specifically, our payment-services context suggests an average transfer in the $50–$5,000 range with a long tail of larger settlement flows. That puts LayerZero ahead of Defiway by a wide margin in expected user economics, and Stargate as a middle ground.

But this doesn't matter for our actual decision because — as established in [`07-protocol-comparison.md`](07-protocol-comparison.md) — no protocol covers our required chain set. We have to set our own fee policy.

## What MCCP's fee model should be

A **hybrid** structure that captures the strengths of both models:

```
fee = max(
  baseFee,              # covers gas + relayer cost
  amount × rateBps,     # percentage component, declining by tier
  capFee                # absolute ceiling for very large transfers
)

baseFee   = $0.30  # roughly covers destination gas across major chains
rateBps   = tiered, 50 bps for small, declining to 5 bps for large
capFee    = $50    # institutional flows never pay more than this
```

The full tiered design is in [`11-fee-policy.md`](11-fee-policy.md).

## Why hybrid wins

For a token issuer running their own cross-chain protocol, the goal is **predictable economics for both the protocol and the user**.

- **Pure fixed fee** is great for the protocol on large transfers but terrible UX for small ones (a $5 transfer costing $0.42 is friction).
- **Pure percentage fee** is great UX for small transfers but punitive for large ones — and the protocol leaves money on the table whenever a small transfer happens, because the actual cost (gas + relayer) is roughly constant.
- **Hybrid (max of base, percentage, cap)** ensures the protocol's actual cost is covered (baseFee floor), the user is treated fairly in the middle (percentage), and large flows aren't penalized (cap).

This is what credit-card processors do. It is what payment rails like Stripe do. It is the right shape for a cross-chain bridge whose costs are partly fixed (gas) and partly proportional to value at risk.

## Concrete example with MCCP hybrid

Proposed parameters:

```
baseFee   = $0.30
rateBps   = 30 bps (0.3%)
capFee    = $50
```

Results:

| Transfer | base | percentage | applied fee | as % |
|----------|------|------------|-------------|------|
| $1 | $0.30 | $0.003 | $0.30 | 30% (bad for very small) |
| $10 | $0.30 | $0.03 | $0.30 | 3% |
| $100 | $0.30 | $0.30 | $0.30 | 0.30% |
| $1,000 | $0.30 | $3.00 | $3.00 | 0.30% |
| $10,000 | $0.30 | $30.00 | $30.00 | 0.30% |
| $20,000 | $0.30 | $60.00 | $50.00 (cap) | 0.25% |
| $100,000 | $0.30 | $300.00 | $50.00 (cap) | 0.05% |
| $1,000,000 | $0.30 | $3,000.00 | $50.00 (cap) | 0.005% |

The cap means a $1M transfer pays $50 — competitive with LayerZero's $0.42 + minor gas markup, and 40× cheaper than Defiway's $2,000.

For very small transfers (<$10) the base fee dominates and the experience is similar to LayerZero (which is acceptable — small transfers are not the value users).

## Tiered rate as a refinement

A flat 30 bps is simple but a tiered structure expresses the protocol's actual cost shape more accurately. Costs are mostly fixed (gas, relayer compute), so the percentage should decline with size:

```
$0 – $100        →  50 bps (0.50%) + base
$100 – $1,000    →  30 bps (0.30%) + base
$1,000 – $10,000 →  15 bps (0.15%)
$10,000 – $100K  →   5 bps (0.05%)
$100K+           →  $50 flat
```

This tiered model produces the friendliest curve across segments. Details in [`11-fee-policy.md`](11-fee-policy.md).

## What this lets us tell users

Every fee in MCCP can be explained in one sentence:

> "We charge whichever is higher: a small base fee that covers our actual gas cost, or a small percentage of your transfer — capped at $50 no matter how large."

This is the kind of statement Stripe uses. It's transparent. It's defensible. It gives users a clear mental model.

And because we run our own protocol, **we can change the policy**. If a competitor undercuts us on a specific tier, we can respond within a single contract upgrade. With LayerZero, we have no such lever — the DVN sets the price.

---

**Previous:** [`07-protocol-comparison.md`](07-protocol-comparison.md)  
**Next:** [`09-why-no-single-protocol-fits.md`](09-why-no-single-protocol-fits.md)
