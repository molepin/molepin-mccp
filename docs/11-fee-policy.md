# 11 — Fee policy

The variable fee model that lets MCCP compete across all transfer sizes.

## The shape of a good fee

Three constraints must be balanced:

1. **Cover real costs.** Gas on the destination chain, relayer compute, multisig signing, monitoring. This is roughly fixed per message regardless of value moved.
2. **Be fair to all transfer sizes.** A user moving $10 shouldn't pay 30% of their transfer. A user moving $1M shouldn't pay 0.2% of their transfer.
3. **Be predictable.** Users should be able to see the policy and reason about their costs without surprise.

## The MCCP formula

```
fee = max(
    baseFee[dstChain],          # destination-chain cost floor
    amountUSD × rate(amountUSD), # tiered percentage
    capFee                      # absolute ceiling
)
```

Three components, each playing a specific role:

- `baseFee` covers the relayer's actual gas spend on the destination chain. Different chains have different gas economics, so this varies per destination.
- The percentage component is **tiered** — the rate declines as the transfer size grows, reflecting the fact that our cost is roughly constant.
- `capFee` puts a hard ceiling on the maximum fee. Without a cap, large transfers would over-pay (since our cost is constant).

## The tiered rate

```
amount             |  rate
-------------------|--------
$0 – $100          |  50 bps (0.50%)
$100 – $1,000      |  30 bps (0.30%)
$1,000 – $10,000   |  15 bps (0.15%)
$10,000 – $100,000 |   5 bps (0.05%)
$100,000+          |  $50 flat (rate doesn't apply)
```

## Concrete results

Combining a $0.30 base, the tiered rate above, and a $50 cap:

| Transfer | base | tier × rate | applied | effective % |
|----------|------|-------------|---------|------------|
| $10 | $0.30 | $0.05 | $0.30 | 3.00% |
| $50 | $0.30 | $0.25 | $0.30 | 0.60% |
| $100 | $0.30 | $0.50 | $0.50 | 0.50% |
| $500 | $0.30 | $1.50 | $1.50 | 0.30% |
| $1,000 | $0.30 | $1.50 | $1.50 | 0.15% |
| $5,000 | $0.30 | $7.50 | $7.50 | 0.15% |
| $10,000 | $0.30 | $5.00 | $5.00 | 0.05% |
| $50,000 | $0.30 | $25.00 | $25.00 | 0.05% |
| $100,000 | $0.30 | $50.00 | $50.00 | 0.05% |
| $500,000 | $0.30 | $50.00 (cap) | $50.00 | 0.01% |
| $1,000,000 | $0.30 | $50.00 (cap) | $50.00 | 0.005% |

The curve is smooth, the maximum is bounded, and the protocol covers its costs on small transfers.

## Comparison with competitors at each segment

| Transfer | MCCP | LayerZero | Defiway | Stargate |
|----------|------|-----------|---------|----------|
| $10 | $0.30 | $0.42 | $0.02 | $0.004 |
| $100 | $0.50 | $0.42 | $0.20 | $0.04 |
| $1,000 | $1.50 | $0.42 | $2.00 | $0.40 |
| $10,000 | $5.00 | $0.42 | $20.00 | $4.00 |
| $100,000 | $50.00 | $0.42 | $200.00 | $40.00 |

MCCP loses to LayerZero on large transfers (because LayerZero has a true fixed-fee model), but beats Defiway across the board and is in the same range as Stargate.

The price MCCP pays for not winning on large transfers is **operational reliability** — we actually process the message instead of letting it sit INFLIGHT for 5 hours.

For our actual users, who we expect to transfer in the $50–$5,000 range, MCCP is competitive with all three.

## Per-chain base fee adjustment

Different destination chains have very different gas economics. The base fee should reflect this:

```
Destination     | typical gas to mint/unlock | baseFee (USD)
----------------|----------------------------|---------------
BSC             |  ~50k gas at 3 gwei BNB    |  $0.15
Polygon         |  ~50k gas at 30 gwei MATIC |  $0.05
Tron            |  ~10 TRX energy            |  $0.30
Solana          |  ~5,000 lamports           |  $0.01
TON             |  ~0.02 TON                 |  $0.10
```

Implementation note: base fees should be settable by governance and re-tuned periodically based on actual relayer cost data.

## Promotional levers

Because MCCP is owner-controlled in Phase 1, we have promotional tools that protocol bridges don't:

- **First-N-transfers free.** New users get their first 3 cross-chain transfers fee-free.
- **Holder discount.** Holders of >X MOL get 25% off cross-chain fees.
- **Volume tier.** Wallets that have moved >$100k across MCCP in the last 30 days get bumped down one tier.
- **Time-window promotions.** "Tron Week" — 50% off all Tron-bound transfers for 7 days.

These are not protocol features; they are business levers. We can A/B test them via contract upgrades, observe what improves volume, and iterate.

## The fee oracle problem

Our percentage calculation is in USD, but our contracts hold tokens. We need a price oracle for MOL/USD on each chain.

Options:

1. **Use an existing oracle** (Chainlink Price Feed for MOL once listed; DEX TWAPs otherwise).
2. **Off-chain price submission with on-chain attestation.** Relayer submits MOL/USD periodically with a multisig signature. Cheap, requires trust in the oracle submitter (us).
3. **Tokenize the fee instead.** Charge fees in stablecoin (USDT/USDC) regardless of which token is being bridged. Cleanest UX, requires user to hold stablecoin.

For Phase 1, option 2 with a 1-hour update cadence is simplest. Phase 2 should migrate to option 1 once Chainlink listing exists.

## Fee accrual and distribution

Fees collected in MCCP accrue to a treasury contract per chain. Initial distribution plan:

```
60%  Operations (relayer running costs, gas reserves)
20%  Security reserve (insurance fund for stuck messages)
20%  Token treasury (MOL holder programs, ecosystem grants)
```

This is operator policy, not protocol policy. It can be updated by governance.

## Why this fee model is the right one

It reflects how the protocol's costs actually behave (mostly fixed per message, with a small variable risk component). It's transparent. It's flexible. It can compete in segments where LayerZero overcharges (small transfers) and where Defiway overcharges (large transfers). And it gives us pricing levers — promotions, discounts, time windows — that no protocol-level bridge can offer.

For a self-operated protocol whose strategic moat is operational responsiveness, the fee schedule should reinforce that moat by being something we can change while LayerZero cannot.

---

**Previous:** [`10-mccp-architecture.md`](10-mccp-architecture.md)  
**Next:** [`12-block-explorer-design.md`](12-block-explorer-design.md)
