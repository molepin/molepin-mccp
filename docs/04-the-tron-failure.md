# 04 — The Tron failure

This is the document that justified the entire pivot. We document the exact transactions, exact times, and exact symptoms.

## Test 1 — BSC → Tron, 100 MP

First real cross-chain transfer:

```javascript
// scripts/08-send-bsc-to-tron.js
const amount = ethers.parseEther("100");
const dstEid = 30420; // Tron

const sendParam = {
  dstEid,
  to: ethers.zeroPadValue(tronRecipientHex, 32),
  amountLD: amount,
  minAmountLD: amount,
  extraOptions: Options.newOptions()
    .addExecutorLzReceiveOption(200_000, 0)
    .toHex(),
  composeMsg: "0x",
  oftCmd: "0x"
};

const quote = await adapter.quoteSend(sendParam, false);
console.log("Native fee:", ethers.formatEther(quote.nativeFee), "BNB");

const tx = await adapter.send(
  sendParam,
  quote,
  deployer.address,
  { value: quote.nativeFee }
);
```

Quote returned: **0.018 BNB (~$10.80)**.

That fee was already alarming — we had seen BSC → Polygon quotes in the $0.40 range — but we accepted it to get our first cross-chain delivery confirmed.

Transaction submitted:

```
TX:    0xcd902d7c78f2c3916c1f89db77c054624f9e257e782e7204239f6bb378b38e23
Chain: BSC mainnet
Cost:  0.018 BNB ($10.80) native fee + ~0.0005 BNB gas
Status (BSC side): SUCCESS — MP locked, OFTSent event emitted
```

LayerZeroScan picked up the message:

```
Source TX: confirmed
DVN: LayerZero Labs → WAITING
Status: INFLIGHT
```

We waited.

## Test 2 — Smaller amount, same pathway

After 30 minutes with no movement, we tried again with 1 MP in case the issue was rate-limit or amount-related:

```
TX:    0x08289a40e9fb4584bdc94ada7b27f0c62b74ea65e0d1e78ce8ffa37d858673b7
Chain: BSC mainnet
Cost:  similar
Status: INFLIGHT (LZ Labs DVN: WAITING)
```

Same symptom. Same DVN status.

After 5 hours: still INFLIGHT. Still WAITING.

By contrast, the next test (BSC → Polygon) would deliver in under a minute.

## Test 3 — BSC → Polygon control

To rule out a problem with our Adapter or the BSC endpoint, we ran the same code path against Polygon:

```javascript
// scripts/09-send-bsc-to-polygon.js
const dstEid = 30109; // Polygon

// ... same sendParam shape
```

Quote returned: **0.0001 BNB (~$0.06)**. Two orders of magnitude cheaper than the Tron quote.

Transaction:

```
TX:    0xc4f9777905adc13c01244832dd09b0d702aa3e9d7f7b415eb440515dcc337099
Chain: BSC mainnet
Cost:  0.0001 BNB ($0.06) native fee + gas
Status (BSC side): SUCCESS
Status (Polygon side): DELIVERED in 58 seconds
DVN: LayerZero Labs → SUCCEEDED
     Google Cloud → SUCCEEDED
```

1 MP confirmed minted on Polygon at the destination address.

This proved:

- Our Adapter contract works.
- Our peer configuration works.
- The BSC endpoint and SendLib work.
- The LZ Labs DVN actively services BSC → Polygon.

The only meaningful difference between the BSC → Polygon (working) and BSC → Tron (stuck) tests was the destination chain.

## Test 4 — After explicit DVN setConfig on Polygon → Tron

We hypothesized that the Tron pathway might just need explicit configuration (not relying on defaults). We wrote `12-set-config-polygon-for-tron.js` to set the Polygon side's send config for the Tron pathway explicitly:

```javascript
const ulnConfig = {
  confirmations: 5n,
  requiredDVNCount: 1,
  optionalDVNCount: 0,
  optionalDVNThreshold: 0,
  requiredDVNs: [POLYGON_LZ_LABS_DVN],
  optionalDVNs: []
};

await endpoint.setConfig(
  polygonOftAddr,
  sendLibAddress,
  [{ eid: 30420, configType: 2, config: encodedUln }]
);
```

Transaction succeeded. Config verified via `getConfig`.

Then we requested a quote for Polygon → Tron:

```
Quote: 128 MATIC (~$46.38) — for the same 1 MP payload
```

**760× the fee of BSC → Polygon.**

This was the decisive piece of evidence. After being told via documentation that Tron is supported and after explicitly configuring the DVN, the protocol returned a quote so high that no sensible user would pay it. We interpret this as the DVN economically refusing to service the Tron pathway, even when contractually configured.

We did not submit the Polygon → Tron transaction.

## What the failure looked like on LayerZeroScan

For the two stuck BSC → Tron messages, LayerZeroScan showed:

```
┌──────────────────────────────────────┐
│ Status: INFLIGHT (>5 hours)          │
├──────────────────────────────────────┤
│ Source                               │
│   BSC mainnet                        │
│   TX 0xcd902d7c... ✓                 │
│   Confirmed in block ✓               │
├──────────────────────────────────────┤
│ Verification                         │
│   LayerZero Labs DVN: WAITING        │
│   (no SUCCEEDED, no FAILED)          │
├──────────────────────────────────────┤
│ Destination                          │
│   Tron mainnet                       │
│   No tx (waiting for verification)   │
└──────────────────────────────────────┘
```

By contrast, the BSC → Polygon view:

```
┌──────────────────────────────────────┐
│ Status: DELIVERED (58 seconds)       │
├──────────────────────────────────────┤
│ LayerZero Labs DVN: SUCCEEDED ✓      │
│ Google Cloud DVN: SUCCEEDED ✓        │
│ Destination TX confirmed ✓           │
└──────────────────────────────────────┘
```

The pattern is clear. The DVN is not in a failed state. It is simply not processing.

## What we lost

- 101 MP locked in the BSC Adapter, currently inaccessible (the lock occurred but no destination mint occurred). Recoverable via LayerZero V2 Endpoint's `nilify`/`burn` admin functions or via an Adapter v2 emergency withdraw, both of which we evaluated.
- 0.018 + 0.018 = 0.036 BNB (~$21.60) in native fees paid to the protocol.
- Several hours waiting for delivery that never came.

## What we gained

- High-confidence empirical evidence that LayerZero's BSC↔Tron pathway is operationally broken for new OApps, regardless of what the documentation says.
- A specific, reproducible test case anyone can re-run.
- A clear understanding that we cannot rely on this pathway for production.

---

**Previous:** [`03-peer-and-dvn-setup.md`](03-peer-and-dvn-setup.md)  
**Next:** [`05-hypothesis-testing.md`](05-hypothesis-testing.md)
