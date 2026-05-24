require("@nomicfoundation/hardhat-toolbox");
require("@layerzerolabs/toolbox-hardhat");
require("dotenv").config();

const PK = process.env.PRIVATE_KEY;
const ACCOUNTS = PK ? [PK] : [];

/**
 * Hardhat config used for MolePin OFT deployment on BSC and Polygon.
 * Tron is handled separately by tronbox.js (see TronBox docs).
 *
 * RPCs: replace with your own (Alchemy / QuickNode / public).
 * BscScan / Polygonscan API keys are required for contract verification.
 */
module.exports = {
  solidity: {
    version: "0.8.22",
    settings: {
      optimizer: { enabled: true, runs: 200 },
      viaIR: false,
    },
  },
  networks: {
    bsc: {
      url: process.env.RPC_BSC || "https://bsc-dataseed1.binance.org",
      chainId: 56,
      accounts: ACCOUNTS,
    },
    polygon: {
      url: process.env.RPC_POLYGON || "https://polygon-rpc.com",
      chainId: 137,
      accounts: ACCOUNTS,
    },
    // Add Ethereum mainnet, Arbitrum, etc. as needed
  },
  etherscan: {
    apiKey: {
      bsc:     process.env.BSCSCAN_API_KEY     || "",
      polygon: process.env.POLYGONSCAN_API_KEY || "",
    },
  },
  layerZero: {
    // Configure peers, DVNs, executor here for `hardhat lz:oapp:wire`
    // See LayerZero V2 docs.
  },
};
