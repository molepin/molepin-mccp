/**
 * TronBox config for MolePinOFT deployment on Tron mainnet.
 *
 * Notes:
 *   - Tron uses a fork of EVM (TVM) — most Solidity works but ecrecover
 *     and the precompile set differ subtly. Test signatures carefully.
 *   - Tron addresses are presented in two formats: Base58 (T...) for the
 *     UI / Tronscan, and 0x... hex internally. Both refer to the same
 *     21-byte address (Tron prepends 0x41).
 *   - Energy + bandwidth are pre-paid resources; you'll need both staked
 *     before deploy or pay TRX directly.
 */
const port = process.env.HOST_PORT || 9090;

module.exports = {
  networks: {
    mainnet: {
      privateKey: process.env.PRIVATE_KEY_TRON,
      userFeePercentage: 100,
      feeLimit: 1500_000_000,        // 1500 TRX max
      fullHost: 'https://api.trongrid.io',
      network_id: '1',
    },
    shasta: {
      privateKey: process.env.PRIVATE_KEY_TRON_TESTNET,
      userFeePercentage: 50,
      feeLimit: 1000_000_000,
      fullHost: 'https://api.shasta.trongrid.io',
      network_id: '2',
    },
    nile: {
      privateKey: process.env.PRIVATE_KEY_TRON_TESTNET,
      userFeePercentage: 100,
      feeLimit: 1000_000_000,
      fullHost: 'https://nile.trongrid.io',
      network_id: '3',
    },
    compilers: {
      solc: { version: '0.8.22' },
    },
  },
  compilers: {
    solc: {
      version: '0.8.22',
      settings: { optimizer: { enabled: true, runs: 200 } },
    },
  },
};
