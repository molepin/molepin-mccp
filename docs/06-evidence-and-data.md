# 06 — Evidence and data

All raw evidence cited in the deployment story, in one place for verification.

## Deployed contract addresses

### BSC mainnet

| Contract | Address | Verified |
|----------|---------|----------|
| MolePin BEP-20 | `0xa7438bCEbbcc966D76270f7A4b1c17e01064A34f` | BscScan ✓ |
| MolePinOFTAdapter | `0x8560428B750093e570497C9eD18B1D08eC176933` | BscScan ✓ |

### Polygon mainnet

| Contract | Address | Verified |
|----------|---------|----------|
| MolePinOFT | `0xa7438bCEbbcc966D76270f7A4b1c17e01064A34f` | Polygonscan ✓ |

### Tron mainnet

| Contract | Address (Base58) | Address (hex) | Verified |
|----------|------------------|---------------|----------|
| MolePinOFT | `TP6V3D5jSxtskHutV4ansYuPUhs1SfACEk` | `0x8FF9eF1A414ffE866A7F37cF56b431D9Dc18B2bD` | Tronscan ✓ |

### Deployer wallet

| Chain | Address |
|-------|---------|
| EVM (BSC, Polygon) | `0xe146875c49F06AabC86f6CaF273c7858d988eEC8` |
| Tron | `TWWMXeL9kdotRtvhQjfNpERF11ZYHx9R2o` |

## Transaction hashes — successful

### BSC → Polygon delivery (the proof that the stack works)

```
TX:        0xc4f9777905adc13c01244832dd09b0d702aa3e9d7f7b415eb440515dcc337099
Chain:     BSC mainnet
Function:  send(SendParam, MessagingFee, refundAddress)
Amount:    1 MP
Dest EID:  30109 (Polygon)
Fee paid:  0.0001 BNB ($0.06 at $600 BNB)
Gas:       ~0.0006 BNB
Total:     ~$0.42
Status:    DELIVERED to Polygon in 58 seconds
DVNs:      LayerZero Labs SUCCEEDED, Google Cloud SUCCEEDED
```

The corresponding Polygon receive transaction confirmed 1 MP minted to the destination address.

## Transaction hashes — stuck

### BSC → Tron, 100 MP

```
TX:        0xcd902d7c78f2c3916c1f89db77c054624f9e257e782e7204239f6bb378b38e23
Chain:     BSC mainnet
Function:  send(SendParam, MessagingFee, refundAddress)
Amount:    100 MP
Dest EID:  30420 (Tron)
Fee paid:  0.018 BNB ($10.80)
Status:    INFLIGHT > 5 hours
DVN:       LayerZero Labs WAITING (not failed, not succeeded)
Result:    100 MP locked in Adapter, no destination mint
```

### BSC → Tron, 1 MP (retest with smaller amount)

```
TX:        0x08289a40e9fb4584bdc94ada7b27f0c62b74ea65e0d1e78ce8ffa37d858673b7
Chain:     BSC mainnet
Function:  send(SendParam, MessagingFee, refundAddress)
Amount:    1 MP
Dest EID:  30420 (Tron)
Fee paid:  ~0.018 BNB
Status:    INFLIGHT > 5 hours
DVN:       LayerZero Labs WAITING
Result:    1 MP locked in Adapter, no destination mint
```

Combined stuck amount: **101 MP locked in BSC Adapter**.

## Fee quote comparison — same week

All quotes captured in the same hour, same wallet, same source code:

| Pathway | Quote | $ equivalent | Multiplier vs Polygon |
|---------|-------|--------------|----------------------|
| BSC → Polygon | 0.0001 BNB | $0.06 | 1× (baseline) |
| BSC → Tron | 0.018 BNB | $10.80 | 180× |
| Polygon → Tron (after explicit setConfig) | 128 MATIC | $46.38 | 773× |

The Polygon → Tron quote is the smoking gun. The pathway is configured. The DVN is named. The fee returned is so high that no rational user would pay it.

## LayerZero V2 Endpoint addresses

```
EVM chains (BSC, Polygon, etc.): 0x1a44076050125825900e736c501f859c50fE728c
Tron:                            0x0Af59750D5dB5460E5d89E268C474d5F7407c061
```

## LayerZero V2 Endpoint IDs (EID)

```
30102  BSC mainnet
30109  Polygon mainnet
30420  Tron mainnet
```

(Full EID list at https://docs.layerzero.network/v2/deployments/deployed-contracts)

## LayerZero metadata API — what we used

The undocumented but functional endpoint that lets you query the full OFT registry:

```
GET https://metadata.layerzero-api.com/v1/metadata/experiment/ofts/list

Optional query params:
  symbols=ENA,USDT,USDC      # filter by token symbol
  chainNames=bsc,polygon     # filter by chain
```

Example response shape:

```json
{
  "ENA": [{
    "name": "Ethena",
    "sharedDecimals": 6,
    "endpointVersion": "v2",
    "deployments": {
      "ethereum": { "address": "0x...", "type": "OFT_ADAPTER", "innerTokenAddress": "0x..." },
      "bsc":      { "address": "0x...", "type": "OFT" },
      "ton":      { "address": "0x...", "type": "OFT_ADAPTER", "innerTokenAddress": "0x..." },
      "solana":   { "address": "...",   "type": "OFT" },
      ...
    }
  }]
}
```

This was the source for proving Ethena's TON deployment is live.

## DVN addresses identified

For future reference, the DVN addresses we identified on each chain:

```
BSC
  LayerZero Labs: 0xfd6865c841c2d64565562fcc7e05e619a30615f0
  Google Cloud:   0x59719489f9a4ad57b54f3886e35aa64174c0d6e8

Polygon
  LayerZero Labs: 0x23de2fe932d9043291f870324b74f820e11dc81a

Tron
  LayerZero Labs: (resolved at runtime via metadata API)
```

## Cross-protocol benchmark — captured from external sources

Fee comparison on Base → Arbitrum USDC (sampled May 2026, source: eco.com/support/cross-chain-bridge-fees-2026):

| Bridge | $1k transfer | $50k transfer | Fee scaling |
|--------|--------------|---------------|-------------|
| CCTP V2 | $0.25–$0.50 | $0.25–$0.50 | Fixed |
| LayerZero OFT | $0.25–$0.50 | $0.25–$0.50 | Fixed |
| Hyperlane Warp | $0.25–$0.50 | $0.25–$0.50 | Fixed |
| Stargate | ~$0.40 | ~$20 | 0.04% |
| Hop | ~$0.40 | ~$20 | 0.04% |
| Synapse | $1–$2 | $50 | 0.1% |
| Defiway | $2 | $100 | 0.2% |

LayerZero is the cheapest option for transfers above ~$200. Defiway is the most expensive percentage-based bridge.

## What we did not (could not) verify directly

- Whether the LZ Labs DVN's behavior on BSC↔Tron is policy (deprioritization) or technical (a software bug). We have only indirect evidence (Ethena works, we don't; pathway accepts setConfig but returns refusal-priced quotes).
- Whether opening a LayerZero support ticket would unstick the messages. We did open one (`#tx-punditcode` channel in Discord) but had not received a substantive response at the time of writing.

These are the limits of what one team can verify externally. They do not change the operational conclusion: **we cannot ship a production product on this pathway as it stands.**

---

**Previous:** [`05-hypothesis-testing.md`](05-hypothesis-testing.md)  
**Next:** [`07-protocol-comparison.md`](07-protocol-comparison.md)
