# 02 — Deployment walkthrough

This document records the actual deployment sequence across BSC, Tron, and Polygon mainnet, with the specific addresses produced.

## Environment

- Repository: a Hardhat + TronBox hybrid project (`MP_TOKEN_V2_TRON`)
- Deployer wallet (single keypair across chains): same private key, same EVM address, derived Tron address
  - EVM address: `0xe146875c49F06AabC86f6CaF273c7858d988eEC8`
  - Tron address: `TWWMXeL9kdotRtvhQjfNpERF11ZYHx9R2o`
- Funded balances at start:
  - BNB: ~0.05 BNB
  - MATIC: ~90 MATIC
  - TRX: ~600 TRX

## LayerZero V2 reference values

```
Endpoint V2 (EVM chains):  0x1a44076050125825900e736c501f859c50fE728c
Endpoint V2 (Tron):        0x0Af59750D5dB5460E5d89E268C474d5F7407c061

Endpoint IDs (EID):
  BSC      30102
  Polygon  30109
  Tron     30420
```

## Step 1 — BSC token (already existed)

The MolePin BEP-20 token was already deployed and verified:

```
Address: 0xa7438bCEbbcc966D76270f7A4b1c17e01064A34f
Standard: BEP-20 (ERC-20 compatible)
Supply: 6,942,151,276,912 MP held by deployer
Verified: BscScan
```

For LayerZero OFT integration, we did not redeploy the token. Instead we deployed an **OFTAdapter** (lockbox model) on top of it.

## Step 2 — BSC OFTAdapter deployment

The Adapter pattern lets you make an existing ERC20 cross-chain-capable without redeploying or migrating the token:

```solidity
// MolePinOFTAdapter inherits from LayerZero V2 OFTAdapter
contract MolePinOFTAdapter is OFTAdapter {
    constructor(
        address _token,        // existing BEP-20 (MolePin)
        address _lzEndpoint,   // LayerZero V2 Endpoint
        address _delegate      // owner / config delegate
    ) OFTAdapter(_token, _lzEndpoint, _delegate) Ownable(_delegate) {}
}
```

Deployed:

```
Address: 0x8560428B750093e570497C9eD18B1D08eC176933
Chain: BSC mainnet
Verified: BscScan
Inner token: 0xa7438bCEbbcc966D76270f7A4b1c17e01064A34f
Gas cost: ~0.008 BNB
```

The Adapter is the "lockbox." When a user sends MP cross-chain, MP is locked here and minted on the destination chain. When the user sends back, the destination MP is burned and the original BSC MP is unlocked.

## Step 3 — Tron OFT deployment

For Tron we deployed a native OFT (mint/burn model) because there is no pre-existing MolePin TRC-20 token to wrap:

```solidity
contract MolePinOFT is OFT {
    constructor(
        string memory _name,
        string memory _symbol,
        address _lzEndpoint,
        address _delegate
    ) OFT(_name, _symbol, _lzEndpoint, _delegate) Ownable(_delegate) {}
}
```

Deployed via TronBox:

```
Address (Base58): TP6V3D5jSxtskHutV4ansYuPUhs1SfACEk
Address (hex):    0x8FF9eF1A414ffE866A7F37cF56b431D9Dc18B2bD
Chain: Tron mainnet
Verified: Tronscan
Initial supply: 0 (minted on receipt of cross-chain messages)
Gas cost: ~120 TRX
```

The hex form matters because LayerZero's peer-setting functions expect `bytes32` addresses; we pad the hex form with leading zeros.

## Step 4 — Polygon OFT deployment

Same source code as Tron, but as an EVM OFT:

```
Address: 0xa7438bCEbbcc966D76270f7A4b1c17e01064A34f
Chain: Polygon mainnet
Verified: Polygonscan
Gas cost: ~0.5 MATIC
```

Note the address matches the BSC token. This is not a coincidence: deterministic CREATE from the same EOA with no prior transactions on Polygon produced the same contract address. We did not pursue CREATE2 for cross-chain address parity, but this happens to give us identical addresses on BSC (token) and Polygon (OFT) for free.

## Total deployment cost

| Step | Chain | Cost |
|------|-------|------|
| Token (pre-existing) | BSC | — |
| OFTAdapter | BSC | ~0.008 BNB ($4.80) |
| OFT | Tron | ~120 TRX ($30) |
| OFT | Polygon | ~0.5 MATIC ($0.20) |
| **Total deployment** | | **~$35** |

Cheap. Cross-chain message fees and the eventual stuck-fund situation added another ~$25, putting total session spend at roughly $60.

## State at end of Step 4

We had three contracts deployed and verified, but no peer relationships set yet. No cross-chain message could be sent. The next document covers peer/DVN configuration.

---

**Previous:** [`01-context-and-goal.md`](01-context-and-goal.md)  
**Next:** [`03-peer-and-dvn-setup.md`](03-peer-and-dvn-setup.md)
