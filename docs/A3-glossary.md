# A3 — Glossary

Terms used throughout this repository, defined for readers who might not be deep in the cross-chain space.

## Cross-chain concepts

**Cross-chain** — Movement of value or data between two separate blockchain networks. Always involves some kind of bridge or protocol because no two blockchains can directly communicate.

**Bridge** — Generic term for any system that moves tokens between chains. Can be centralized (custodial), federated (multisig), or protocol-based.

**Wrapped token** — A token on chain B that represents a token on chain A. Usually 1:1 backed, with the original locked in a vault. Older bridge model with accounting complexity.

**Lock and mint** — Bridge pattern where source-chain tokens are locked in a contract while destination-chain tokens are minted in equivalent amount. Reverse direction (destination burn, source unlock) restores the original.

**Burn and mint** — Bridge pattern where source-chain tokens are burned and destination-chain tokens are minted. Used when a single canonical supply across chains is desired.

**Liquidity-pool bridge** — Bridge that holds liquidity reserves on both chains. Transfers swap from source-chain reserve into destination-chain reserve. No locking or burning; faster but capital-intensive.

**Intent-based bridge** — Newer model where a "solver" front-runs the user's intent on the destination chain and settles on the source chain later. Across protocol is the canonical example.

**Pathway** — A specific source-chain to destination-chain pair (e.g. "BSC ↔ Tron pathway"). Each pathway has independent configuration, fees, and operational characteristics.

## LayerZero-specific terms

**LayerZero V2** — The current major version of the LayerZero cross-chain messaging protocol. Released 2024, replaces V1.

**Endpoint** — The LayerZero contract deployed once per chain. The entry and exit point for all LayerZero messages on that chain.

**Endpoint ID (EID)** — LayerZero's chain identifier, distinct from native chain IDs. Examples: BSC = 30102, Polygon = 30109, Tron = 30420.

**OApp** — Omnichain Application. Any smart contract that uses LayerZero to send or receive cross-chain messages.

**OFT** — Omnichain Fungible Token. The LayerZero standard for cross-chain tokens. Implements ERC-20 plus LayerZero send/receive logic.

**OFT Adapter** — A wrapper contract that turns an existing ERC-20 (which can't be modified) into a LayerZero OFT. Used by projects that already had a deployed token before adopting LayerZero. Uses lock-and-mint on the source chain.

**DVN (Decentralized Verifier Network)** — A network of independent verifiers in LayerZero V2 that attests messages crossing the bridge. Each OApp configures which DVNs must verify its messages.

**Executor** — The role in LayerZero V2 that actually invokes the destination contract once verification is complete. Distinct from DVNs (which verify) and the user (who initiates).

**SendLib / ReceiveLib** — LayerZero V2's modular library system for the actual send/receive logic. Allows future protocol upgrades without redeploying every OApp.

**lzReceive** — The standard function name on a LayerZero V2 receiver contract. The Executor calls this after DVN verification.

**LayerZeroScan** — LayerZero's official block explorer for cross-chain messages. The transparency layer that makes the protocol trustable.

## Wormhole-specific terms

**Guardian** — A node in Wormhole's validator network. There are 19 Guardian operators. They collectively attest cross-chain messages.

**VAA (Verified Action Approval)** — A Wormhole message signed by enough Guardians to be considered verified. Anyone can submit a VAA to the destination chain for execution.

**NTT (Native Token Transfer)** — Wormhole's standard for cross-chain native tokens. Analogous to LayerZero's OFT.

**Portal** — Wormhole's flagship token bridge. Sometimes used interchangeably with "Wormhole" though Wormhole is the messaging layer and Portal is one app built on it.

## Chainlink CCIP terms

**CCIP** — Chainlink's Cross-Chain Interoperability Protocol. The cross-chain messaging product from Chainlink.

**CCT (Cross-Chain Token)** — CCIP's token standard, analogous to LayerZero OFT and Wormhole NTT.

**Risk Management Network** — CCIP's secondary independent network that double-checks messages. Designed to prevent single-point-of-failure exploits.

## Terms specific to this repository

**MOL** — The token symbol for MolePin.

**MolePin** — The project name. A multichain utility token deployed across BSC, Polygon, and Tron.

**MCCP** — MolePin Cross-Chain Protocol. The self-operated cross-chain protocol described in this repository.

**MCCP Endpoint** — The MCCP equivalent of a LayerZero Endpoint. Per-chain entry point.

**MCCP Adapter** — The lock/unlock contract on the source chain (BSC).

**MCCP Token** — The mint/burn contract on a destination chain (Polygon, Tron, etc).

**MCCP Relayer** — The off-chain service that listens for source-chain events, attests them, and triggers destination-chain delivery.

**MCCP Scan** — The block explorer for MCCP messages. To be hosted at scan.molepin.com.

**IC (Interchange)** — Marketing metaphor used internally. Each blockchain is a "highway," MCCP is the "interchange" connecting them.

## Chain identifiers (quick reference)

| Chain | Native chain ID | LayerZero EID | MCCP chain ID |
|-------|----------------|---------------|---------------|
| Ethereum | 1 | 30101 | 6 (planned) |
| BSC | 56 | 30102 | 1 |
| Polygon | 137 | 30109 | 2 |
| Tron | 728126428 | 30420 | 3 |
| Solana | (not numeric) | 30168 | 4 (planned) |
| TON | (not numeric) | 30343 | 5 (planned) |
| Arbitrum | 42161 | 30110 | 7 (planned) |
| Base | 8453 | 30184 | 8 (planned) |

## Unit conventions

**Wei (EVM)** — Smallest unit of ETH. 1 ETH = 10^18 wei. Same convention used for most ERC-20 tokens (18 decimals by default).

**Gwei** — 10^9 wei. Used for gas prices. "10 gwei" means 10 × 10^9 wei per gas unit.

**Sun (Tron)** — Smallest unit of TRX. 1 TRX = 10^6 sun.

**Lamport (Solana)** — Smallest unit of SOL. 1 SOL = 10^9 lamports.

**Nanoton (TON)** — Smallest unit of TON. 1 TON = 10^9 nanoton.

**Shared decimals** — LayerZero OFT concept. Two chains' OFT contracts can agree on a shared decimal precision for cross-chain transfers (e.g. 6 decimals) even if their local decimals differ. Prevents precision loss on chains with different native conventions.

## Common abbreviations

- **DEX** — Decentralized Exchange.
- **CEX** — Centralized Exchange.
- **TVL** — Total Value Locked.
- **PoC** — Proof of Concept.
- **MVP** — Minimum Viable Product.
- **dApp** — Decentralized Application.
- **EOA** — Externally Owned Account (an account controlled by a private key, as opposed to a contract).
- **HSM** — Hardware Security Module. Specialized hardware for storing cryptographic keys.
- **TPS** — Transactions Per Second.
- **TWAP** — Time-Weighted Average Price.

---

**Previous:** [`A2-scripts-reference.md`](A2-scripts-reference.md)  
**Next:** [`A4-references.md`](A4-references.md)
