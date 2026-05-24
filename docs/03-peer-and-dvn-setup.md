# 03 — Peer and DVN setup

LayerZero V2 requires explicit configuration before any cross-chain message can be sent. Two configurations are mandatory: **peers** (which contract on the destination chain to trust) and **DVNs** (which verifiers to require for message acceptance).

## Peer mesh design

We chose a **full mesh**, not a hub-spoke topology. Every chain knows about every other chain directly:

```
BSC ↔ Polygon
BSC ↔ Tron
Polygon ↔ Tron
```

Hub-spoke (everything goes through BSC) would have been simpler operationally but doubles the cost and latency of any non-BSC pathway. Full mesh costs more setup transactions but gives the cleanest user experience.

## Peer setup transactions

### BSC ↔ Polygon

On BSC, point the Adapter at the Polygon OFT:

```javascript
await adapter.setPeer(
  30109,                                 // Polygon EID
  ethers.zeroPadValue(polygonOftAddr, 32) // bytes32 form
);
```

On Polygon, point the OFT back at the BSC Adapter:

```javascript
await polygonOft.setPeer(
  30102,                                 // BSC EID
  ethers.zeroPadValue(bscAdapterAddr, 32)
);
```

Both transactions succeeded immediately. Each cost ~0.001 of native currency.

### BSC ↔ Tron

Same pattern but the Tron side requires TronWeb instead of ethers:

```javascript
// BSC side
await adapter.setPeer(
  30420,                                       // Tron EID
  '0x000000000000000000000000' + tronHexAddr.slice(2)
);

// Tron side (TronWeb)
const tronOft = await tronWeb.contract().at(tronOftAddr);
await tronOft.setPeer(
  30102,
  '0x000000000000000000000000' + bscAdapterHexAddr.slice(2)
).send({ feeLimit: 100_000_000 });
```

Both succeeded. The Tron transaction confirmed in ~3 seconds.

### Polygon ↔ Tron

Same pattern. Both directions configured successfully.

## DVN configuration — the critical decision

In LayerZero V2, an OApp (your contract) declares which DVNs must verify any incoming message. If no DVN is explicitly configured for a pathway, the LayerZero default is used.

The defaults at the time of deployment:

```
Default Send Library:    BSC, Polygon → LayerZero V2 SendUln302
Default Receive Library: same on receive side
Default DVN config:      single DVN, LayerZero Labs (LZ Labs)
Default required DVNs:   [LZ Labs DVN address]
Default optional DVNs:   [Google Cloud DVN] with threshold 1
```

For the first round of testing we accepted the defaults. The thinking: if LayerZero recommends a default, it should work; we can harden the DVN set later if needed for production.

This decision will become relevant later.

## DVN addresses on each chain

These are the LayerZero Labs DVN addresses we eventually identified:

```
BSC      LZ Labs DVN: 0xfd6865c841c2d64565562fcc7e05e619a30615f0
Polygon  LZ Labs DVN: 0x23de2fe932d9043291f870324b74f820e11dc81a
Tron     LZ Labs DVN: (resolved via metadata API at runtime)
```

The Polygon DVN address was the trickiest to find — the LayerZero docs page for Polygon DVNs was incomplete and we had to query the LayerZero metadata API directly:

```bash
curl 'https://metadata.layerzero-api.com/v1/metadata/deployments?chainKey=polygon'
```

We saved this lesson into our config file (`lib/lz-config.js`) for future reference.

## Verification with `getConfig`

LayerZero V2 exposes a read function on the Endpoint that returns the active config for any pathway. We used this to verify each pathway after setup:

```javascript
const config = await endpoint.getConfig(
  oftAddress,
  receiveLibraryAddress,
  remoteEid,
  2 // CONFIG_TYPE_ULN
);
```

Decoded output for BSC → Polygon:

```
confirmations: 5
requiredDVNCount: 1
optionalDVNCount: 1
optionalDVNThreshold: 1
requiredDVNs: [LZ Labs DVN]
optionalDVNs: [Google Cloud DVN]
```

Looked fine.

Decoded output for BSC → Tron:

```
confirmations: 5
requiredDVNCount: 1
optionalDVNCount: 0
optionalDVNThreshold: 0
requiredDVNs: [LZ Labs DVN]
optionalDVNs: []
```

Also looked fine on paper. But the practical behavior would diverge dramatically.

## State at end of peer/DVN setup

All three pathways were configured:

- BSC ↔ Polygon: peers set, DVN config confirmed
- BSC ↔ Tron: peers set, DVN config confirmed
- Polygon ↔ Tron: peers set, DVN config confirmed

The first real cross-chain transfer was now ready to be attempted. We expected delivery in under five minutes for each pathway.

---

**Previous:** [`02-deployment-walkthrough.md`](02-deployment-walkthrough.md)  
**Next:** [`04-the-tron-failure.md`](04-the-tron-failure.md)
