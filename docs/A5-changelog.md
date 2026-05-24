# A5 — Changelog

## v1.0 — 2026 (Repository launch)

**Initial public release.**

### Added

- **14 main documents** (01 Context through 14 Roadmap), English and Korean
- **5 appendices** (Addresses, Scripts, Glossary, References, Changelog)
- **LayerZero V2 OFT deployment detail** — BSC, Polygon, Tron mainnet contracts + all verified addresses
- **Tron failure evidence** — two stuck transaction hashes, LayerZeroScan state, cost analysis
- **MCCP design** — contract interfaces, relayer architecture, explorer design
- **Fee policy** — tiered model (50/30/15/5 bps), $0.30 floor, $50 cap
- **Security model** — Phase 1-4 progression
- **Roadmap** — 6-month timeline with gating criteria
- **Source code** — Solidity contracts, Hardhat/TronBox scripts, Node.js relayer, Next.js explorer
- **Issue templates** — verification questions + reproduction reports
- **CC-BY-4.0 / MIT license**

### Known limitations

- **Single signer (Phase 1)** — multisig migration scheduled for Phase 2 (~10 weeks)
- **Fee USD estimates** — Phase 1 assumes 1 MOL ≈ $1; Phase 2 adds price oracle
- **Per-transfer cap** — $50k in Phase 1 (intentionally conservative)
- **MCCP mainnet addresses** — not yet deployed; will be added upon launch

### Known ambiguities

- Our conclusion about Tron DVN behavior is based on mainnet transactions at our point in time. We do not claim Tron is "broken forever" — only that new OApps face this issue at scale today.

## Future changes (planned)

- v1.1 — Contract addresses upon Phase 1 mainnet deployment
- v1.2 — Phase 1 audit results
- v2.0 — On Phase 2 (multisig migration) completion
- v3.0 — On Phase 3 (validator network) completion

## Contributing

The repository is alive. All changes will be tracked via PRs and noted in this log. External contributions are welcome (see CONTRIBUTING.md).

---

**Previous:** [`A4-references.md`](A4-references.md)
