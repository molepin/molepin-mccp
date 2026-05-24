# 05 — Hypothesis testing

After the BSC → Tron transfers stuck, we worked through hypotheses systematically rather than guessing or randomly tweaking config. This document records each hypothesis, the test, and the result.

## Hypothesis 1 — Our Adapter contract is buggy

**Test:** Try the same code path against a different destination (Polygon).

**Result:** ❌ Rejected. BSC → Polygon delivered in 58 seconds with the same Adapter contract, same source code, same deployer. The Adapter is not the problem.

## Hypothesis 2 — Our peer configuration is wrong

**Test:** Read peer config back on both BSC and Tron sides using `peers(eid)`.

**Result:** ❌ Rejected. Both sides return the correct counterparty address.

```javascript
// BSC side
await adapter.peers(30420);
// Returns: 0x0000000000000000000000008FF9eF1A414ffE866A7F37cF56b431D9Dc18B2bD ✓

// Tron side
await tronOft.peers(30102).call();
// Returns: 0x0000000000000000000000008560428B750093e570497C9eD18B1D08eC176933 ✓
```

## Hypothesis 3 — Insufficient gas on destination

**Test:** Increase `addExecutorLzReceiveOption` from 200k to 500k. Re-quote.

**Result:** ❌ Rejected. Quote barely changes. The gas option is not why messages don't get verified — verification happens before execution.

## Hypothesis 4 — Tron endpoint is misconfigured

**Test:** Check Endpoint address on Tron explorer, compare against LayerZero V2 published address.

**Result:** ❌ Rejected. Endpoint matches the official deployment.

```
Expected: 0x0Af59750D5dB5460E5d89E268C474d5F7407c061
On chain: 0x0Af59750D5dB5460E5d89E268C474d5F7407c061
```

## Hypothesis 5 — Our DVN config is wrong

**Test:** Read send config via `getConfig` and decode.

**Result:** ❌ Rejected. Config looks identical in structure to the Polygon config (which works).

We then went further: we explicitly called `setConfig` to override with our own DVN selection, just in case the defaults were not actually being applied:

```javascript
await endpoint.setConfig(
  oftAddress,
  sendLibAddress,
  [{ eid: 30420, configType: 2, config: encodedUln }]
);
```

This was the `12-set-config-polygon-for-tron.js` script. The subsequent quote came back as 128 MATIC (~$46) — a refusal price, not a real fee.

## Hypothesis 6 — LayerZero Labs DVN doesn't service BSC↔Tron for new OApps

**Test:** Look at whether any large project actually has working BSC↔Tron OFT pathways.

**Method:** Query LayerZero's metadata API:

```bash
curl 'https://metadata.layerzero-api.com/v1/metadata/experiment/ofts/list?symbols=USDT'
```

**Result:** ✅ **Confirmed.** A few large projects (Tether's USDT0, Stargate-routed assets) have Tron deployments. New OApps without volume seem to be deprioritized by the DVN's processing queue.

This is not stated explicitly anywhere in LayerZero docs. It is an emergent behavior of the DVN operator's economic model. The DVN is paid per message; processing low-volume pathways for new tokens is not economically attractive at the same priority as servicing $5B Ethena flow.

## Hypothesis 7 — The pathway works but only for projects above a certain threshold

**Test:** Check Ethena (USDe, ENA) deployments on TON via the registry:

```bash
curl 'https://metadata.layerzero-api.com/v1/metadata/experiment/ofts/list?symbols=ENA'
```

**Result:** ✅ **Confirmed.** Ethena's ENA token has a live TON deployment:

```json
{
  "ENA": [{
    "deployments": {
      "ton": {
        "address": "0x0f87d442a6b820e642ae9ad262f2e07b9c529cb4f070b9152ef362604c69b392",
        "type": "OFT_ADAPTER",
        "innerTokenAddress": "0x058591596327b4965b25efce4ecce246f504fa3d7c9851d9a20b853de6506e1e"
      }
    }
  }]
}
```

The TON pathway is real and functional — for Ethena. For us, the same protocol same software produces no delivery. The difference is project scale, not protocol capability.

## Hypothesis 8 — Hardening DVNs to 4/4 would fix it

**Test:** Look at Ethena's actual DVN config. Ethena announced an upgrade from 2/2 to 4/4 DVNs in April 2026.

**Result:** ⚠️ **Inconclusive.** This might help, but it would also significantly increase our fee per message. We did not test this because:

1. The DVN refusal pattern suggests the issue is economic prioritization, not security threshold.
2. Adding more DVNs (each charging per message) makes the economic problem worse, not better.
3. Even if it worked, our fee per BSC↔Tron message would become prohibitive for our expected transaction sizes.

## Summary of hypothesis testing

| # | Hypothesis | Result |
|---|-----------|--------|
| 1 | Adapter buggy | Rejected — BSC→Polygon works |
| 2 | Peer config wrong | Rejected — reads back correctly |
| 3 | Insufficient gas | Rejected — verification problem, not execution |
| 4 | Tron endpoint wrong | Rejected — matches official address |
| 5 | DVN config wrong | Rejected — config valid, explicit set also fails |
| 6 | DVN deprioritizes new OApps | **Confirmed** |
| 7 | Large projects work, small don't | **Confirmed** (Ethena live on TON) |
| 8 | More DVNs would fix it | Inconclusive but probably economically worse |

## What this means strategically

The pathway is not technically broken. It is **operationally broken for our scale**.

If MolePin grows to Ethena-scale ($5B), the same pathway will likely become functional because the economics flip in our favor. But that creates an uncomfortable dependency: we cannot launch our cross-chain product until we are large enough for the protocol to care about us. And we cannot get large without a working cross-chain product.

This is the bootstrapping problem that pushed us toward self-operating the pathway ourselves (MCCP). A self-operated Relayer doesn't need to be "economically attractive" to process our messages — we run it because we need it to work.

---

**Previous:** [`04-the-tron-failure.md`](04-the-tron-failure.md)  
**Next:** [`06-evidence-and-data.md`](06-evidence-and-data.md)
