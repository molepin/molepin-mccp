# A4 — References

External sources cited throughout the documentation, with notes on what each source supports.

## LayerZero official

- **LayerZero V2 Docs** — https://docs.layerzero.network/v2  
  The canonical protocol reference. Used for endpoint addresses, EID assignments, OFT standard, send/receive library specifications.

- **LayerZero OFT Standard** — https://docs.layerzero.network/v2/home/token-standards/oft-standard  
  Reference for OFT and OFTAdapter design patterns. Source for the lock-and-mint vs burn-and-mint distinction.

- **LayerZero Supported Networks** — https://docs.layerzero.network/v2/deployments/deployed-contracts  
  Authoritative list of EIDs and deployed Endpoint addresses per chain.

- **LayerZero OFT Transfer API** — https://docs.layerzero.network/v2/tools/api/oft-examples  
  Documentation for the metadata API endpoint we used extensively (`https://metadata.layerzero-api.com/v1/metadata/experiment/ofts/list`).

- **LayerZero Scan** — https://layerzeroscan.com  
  Used to observe message status during deployment. Source of the INFLIGHT/DELIVERED/FAILED status observations.

- **LayerZero Blog: 25 Stats from 2025** — https://layerzero.network/blog/25-stats-explaining-how-crypto-accelerated-in-2025  
  Source for the $150B+ total volume and 1.2M daily messages claims.

- **TON × LayerZero Announcement** — https://blog.ton.org/ton-layer-zero  
  Source for the claim that Ethena's USDe ($5B asset) was the first asset to go live on TON via LayerZero OFT.

## Wormhole

- **Wormhole Docs — Supported Networks** — https://wormhole.com/docs/products/reference/supported-networks/  
  Fetched directly to verify TON is not in the supported list for any Wormhole product (NTT, WTT, CCTP, Connect).

- **Wormhole NTT Overview** — https://wormhole.com/docs/products/token-transfers/native-token-transfers/overview/  
  Reference for the Native Token Transfer model.

## Chainlink CCIP

- **CCIP Documentation** — https://docs.chain.link/ccip  
  Reference for the CCT (Cross-Chain Token) standard and supported chains.

- **BlockEden Analysis of CCIP** — https://blockeden.xyz/blog/2026/01/12/chainlink-ccip-cross-chain-interoperability-tradfi-bridge/  
  Source for the comparison between LayerZero, Wormhole, and CCIP market shares (LayerZero 75% as of September 2025).

## Defiway

- **Defiway Homepage** — https://bridge.defiway.com/  
  Directly fetched. Source for the statement: "Currently we support only leading cryptocurrencies, such as ETH, USDT, USDC, USD1, BTC." This is the basis for ruling out Defiway for custom token integration.

- **Defiway Blog — Best Tron Cross-Chain Bridges in 2026** — https://defiway.com/blog/best-tron-cross-chain-bridges  
  Source for Defiway's self-positioning as a Tron+TON+Solana-capable bridge with 0.2% flat fee. Also lists competing bridges.

## Cross-chain fee comparisons

- **Eco.com — Cross-Chain Bridge Fees 2026** — https://eco.com/support/en/articles/15197981-cross-chain-bridge-fees-2026-every-major-bridge-compared  
  Source for the empirical fee data comparing CCTP, LayerZero, Hyperlane, Stargate, Hop, Synapse, Connext, Across, and Defiway on the same Base→Arbitrum USDC route.

- **Eco.com — Best Solana Bridge for 2026** — https://eco.com/support/en/articles/13017848-best-solana-bridge-for-2026  
  Reference for the Allbridge Core, Mayan Finance, Wormhole, Synapse, deBridge analysis.

- **Eco.com — Cross-Chain Transaction Tracking** — https://eco.com/support/en/articles/14730723-cross-chain-transaction-tracking  
  Reference for the LayerZero Scan vs Wormhole Explorer vs Axelarscan distinctions.

- **Eco.com — LayerZero Architecture 2026** — https://eco.com/support/en/articles/13714024-layerzero-architecture-and-zro-2026-guide  
  Source for the 733+ omnichain tokens, $166.9B cumulative volume statistic.

## Cross-chain protocol comparison

- **Yellow.com — Comparing IBC, Wormhole, LayerZero, CCIP** — https://yellow.com/research/cross-chain-messaging-comparing-ibc-wormhole-layerzero-ccip-and-more  
  Source for the strategic comparison across 10 cross-chain protocols. Background on why each protocol exists and what segment it serves.

- **DefiLlama Bridge Volume Rankings** — https://defillama.com/bridges  
  Live reference for cumulative bridge volumes.

## Tron bridge landscape

- **Datawallet — Bridge from Solana to Tron** — https://www.datawallet.com/crypto/bridge-solana-to-tron  
  Source for the practical Tron bridging options (Rhino.fi, deBridge, etc.) and the recognition that USDT is the standard cross-chain asset.

- **RankFi — 4 Ways to Bridge to Tron** — https://rankfi.com/how-to-bridge-to-tron/  
  Reference for available consumer bridges to Tron.

- **CryptoRank — How to Bridge from Solana to TRON** — https://cryptorank.io/news/feed/177e3-how-to-bridge-from-solana-to-tron  
  Reference for Solana-Tron specific bridging.

## TON bridge landscape

- **Symbiosis — TON to Solana** — https://symbiosis.finance/bridge-ton-to-sol  
  Note: Symbiosis confirms its TON-Solana bridge is one-way only at the time of writing.

## Security incidents (for the security model discussion)

- **Wormhole Hack 2022** — Various sources. $325M loss. Cited in [`13-security-model.md`](13-security-model.md).

- **Nomad Hack 2022** — $190M loss.

- **Ronin Hack 2022** — $625M loss.

- **Multichain Collapse 2023** — ~$130M loss when a single keyholder disappeared.

- **USDC Wormhole Bridge Freeze 2025** — $1.4B frozen across seven chains for weeks due to an internal bug, per the Wormhole token analysis by CoinMarketCap.

- **KelpDAO Single-Validator Exploit** — $292M loss in early 2026 per recent industry reporting.

These incidents collectively support the observation that cross-chain protocols are a high-value target and have a mixed operational track record.

## Tooling

- **Hardhat** — https://hardhat.org  
  EVM development environment used for BSC and Polygon deployments.

- **TronBox** — https://github.com/tronprotocol/tronbox  
  Tron-specific deployment tool.

- **TronWeb** — https://github.com/tronprotocol/tronweb  
  Tron JavaScript SDK used in scripts.

- **OpenZeppelin Contracts** — https://github.com/OpenZeppelin/openzeppelin-contracts  
  Used as the base for `Ownable`, `Pausable`, ERC-20 implementations.

- **`@layerzerolabs/lz-v2-utilities`** — npm package. Used for Options encoding.

## Block explorers

- **BscScan** — https://bscscan.com
- **Polygonscan** — https://polygonscan.com
- **Tronscan** — https://tronscan.org
- **LayerZeroScan** — https://layerzeroscan.com

---

**Previous:** [`A3-glossary.md`](A3-glossary.md)
