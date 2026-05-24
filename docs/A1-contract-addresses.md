# A1 — Contract addresses

All deployed addresses cited in this repository, in one consolidated reference.

## Current LayerZero V2 OFT deployment

### BSC mainnet (chain ID 56, LZ EID 30102)

| Contract | Address | Type | Explorer |
|----------|---------|------|----------|
| MolePin Token | `0xa7438bCEbbcc966D76270f7A4b1c17e01064A34f` | BEP-20 | [BscScan](https://bscscan.com/address/0xa7438bCEbbcc966D76270f7A4b1c17e01064A34f) |
| MolePinOFTAdapter | `0x8560428B750093e570497C9eD18B1D08eC176933` | LayerZero V2 OFT Adapter | [BscScan](https://bscscan.com/address/0x8560428B750093e570497C9eD18B1D08eC176933) |

### Polygon mainnet (chain ID 137, LZ EID 30109)

| Contract | Address | Type | Explorer |
|----------|---------|------|----------|
| MolePinOFT | `0xa7438bCEbbcc966D76270f7A4b1c17e01064A34f` | LayerZero V2 OFT | [Polygonscan](https://polygonscan.com/address/0xa7438bCEbbcc966D76270f7A4b1c17e01064A34f) |

### Tron mainnet (chain ID 728126428, LZ EID 30420)

| Contract | Address (Base58) | Address (hex) | Explorer |
|----------|------------------|---------------|----------|
| MolePinOFT | `TP6V3D5jSxtskHutV4ansYuPUhs1SfACEk` | `0x8FF9eF1A414ffE866A7F37cF56b431D9Dc18B2bD` | [Tronscan](https://tronscan.org/#/contract/TP6V3D5jSxtskHutV4ansYuPUhs1SfACEk) |

## Deployer / owner wallet

The same key controls all three chains:

| Chain | Address |
|-------|---------|
| EVM (BSC, Polygon) | `0xe146875c49F06AabC86f6CaF273c7858d988eEC8` |
| Tron | `TWWMXeL9kdotRtvhQjfNpERF11ZYHx9R2o` |

## LayerZero V2 infrastructure addresses

These are not our contracts; they are LayerZero's deployed endpoints that our contracts call into.

### Endpoint V2

| Chain | Address |
|-------|---------|
| EVM (BSC, Polygon, all major EVM) | `0x1a44076050125825900e736c501f859c50fE728c` |
| Tron | `0x0Af59750D5dB5460E5d89E268C474d5F7407c061` |

### DVNs identified

| Chain | Operator | Address |
|-------|----------|---------|
| BSC | LayerZero Labs | `0xfd6865c841c2d64565562fcc7e05e619a30615f0` |
| BSC | Google Cloud | `0x59719489f9a4ad57b54f3886e35aa64174c0d6e8` |
| Polygon | LayerZero Labs | `0x23de2fe932d9043291f870324b74f820e11dc81a` |
| Tron | LayerZero Labs | (queried from metadata API at runtime) |

### Send libraries

| Chain | SendLib (V2) |
|-------|--------------|
| BSC | `0x9F8C645f2D0b2159767Bd6E0839DE4BE49e823DE` |
| Polygon | `0x6c26c61a97006888ea9E4FA36584c7df57Cd9dA3` |

(Verify against the LayerZero V2 deployments page before use; addresses can change in major version updates.)

## Verified contract sources

All three deployed contracts have verified source code visible on the respective explorers. The source files are also included in this repository under `sourcecode/contracts/`:

- `MolePinOFTAdapter.sol` — BSC adapter
- `MolePinOFT.sol` — Polygon and Tron OFT (identical source, different deployments)

## Future MCCP deployment plan

The following addresses will be assigned during Phase 1 mainnet launch. Placeholders for documentation.

### MCCP v0.1 (planned)

| Contract | Chain | Address |
|----------|-------|---------|
| MCCPAdapter | BSC | TBD |
| MCCPToken | Polygon | TBD |
| MCCPToken | Tron | TBD |
| MCCPRelayer (off-chain) | — | scan.molepin.com |

This table will be updated as deployments occur. The address history is permanent: we do not redeploy and overwrite once mainnet contracts are published.

## How to verify any contract listed above

For EVM chains:

```bash
# Read contract code (Etherscan-compatible APIs)
curl 'https://api.bscscan.com/api?module=contract&action=getsourcecode&address=0x...&apikey=YOUR_KEY'

# Read storage (any RPC)
cast call 0x8560428B750093e570497C9eD18B1D08eC176933 "token()" --rpc-url https://bsc-dataseed.binance.org
```

For Tron:

```bash
# Via TronGrid
curl 'https://api.trongrid.io/v1/contracts/TP6V3D5jSxtskHutV4ansYuPUhs1SfACEk'
```

## Notes on the BSC and Polygon address coincidence

`0xa7438bCEbbcc966D76270f7A4b1c17e01064A34f` appears twice:

- On **BSC**, it is the MolePin BEP-20 token contract (deployed earlier).
- On **Polygon**, it is the MolePinOFT contract (deployed later).

This is a coincidence of deterministic CREATE: the same deployer EOA, with no prior transactions on Polygon, naturally produces the same contract address on Polygon as the n-th contract was deployed on BSC. We did not use CREATE2 for parity; this happened on its own.

The address coincidence is convenient for users but is **not** what makes the cross-chain functionality work. The cross-chain functionality is the peer relationship set in LayerZero, not the address match.

---

**Next:** [`A2-scripts-reference.md`](A2-scripts-reference.md)
