# A2 — Scripts reference

The Hardhat / TronBox scripts used during the LayerZero deployment work, with brief descriptions of each. Full source files are in `sourcecode/scripts/`.

## Scripts directory

```
scripts/
├── 01-deploy-bsc-adapter.js     # Deploy MolePinOFTAdapter on BSC
├── 02-deploy-tron-oft.js        # Deploy MolePinOFT on Tron (via TronBox)
├── 03-setpeer-bsc-tron.js       # BSC↔Tron peer setup
├── 04-quote-and-send.js         # Quote and send a test transfer
├── 05-check-pathway-status.js   # Read peer + getConfig for diagnosis
├── 06-deploy-polygon-oft.js     # Deploy MolePinOFT on Polygon
├── 07-setpeer-polygon.js        # BSC↔Polygon peer setup
├── 08-send-bsc-to-tron.js       # Production send BSC → Tron
├── 09-send-bsc-to-polygon.js    # Production send BSC → Polygon (worked)
├── 10-setpeer-polygon-tron.js   # Polygon↔Tron peer setup
├── 11-send-polygon-to-tron.js   # Polygon → Tron (revealed 760× fee)
└── 12-set-config-polygon-for-tron.js  # Explicit DVN config attempt
```

## Common patterns

### Loading deployment context

Most scripts share this header:

```javascript
const { ethers } = require("hardhat");
const { Options } = require("@layerzerolabs/lz-v2-utilities");
require("dotenv").config();

const ADDR = {
  bsc: {
    endpoint: "0x1a44076050125825900e736c501f859c50fE728c",
    token:    "0xa7438bCEbbcc966D76270f7A4b1c17e01064A34f",
    adapter:  "0x8560428B750093e570497C9eD18B1D08eC176933",
    eid:      30102
  },
  polygon: {
    endpoint: "0x1a44076050125825900e736c501f859c50fE728c",
    oft:      "0xa7438bCEbbcc966D76270f7A4b1c17e01064A34f",
    eid:      30109
  },
  tron: {
    endpoint: "0x0Af59750D5dB5460E5d89E268C474d5F7407c061",
    oft:      "0x8FF9eF1A414ffE866A7F37cF56b431D9Dc18B2bD",
    oftBase58: "TP6V3D5jSxtskHutV4ansYuPUhs1SfACEk",
    eid:      30420
  }
};

const [signer] = await ethers.getSigners();
console.log(`Signer: ${signer.address}`);
```

### The quote-and-send pattern (most-used script body)

```javascript
const adapter = await ethers.getContractAt("MolePinOFTAdapter", ADDR.bsc.adapter);

const amountLD = ethers.parseEther("1");  // 1 MP
const dstEid   = 30109;                    // Polygon

const sendParam = {
  dstEid,
  to: ethers.zeroPadValue(recipientAddress, 32),
  amountLD,
  minAmountLD: amountLD,
  extraOptions: Options.newOptions()
    .addExecutorLzReceiveOption(200_000n, 0)
    .toHex(),
  composeMsg: "0x",
  oftCmd: "0x"
};

const quote = await adapter.quoteSend(sendParam, false);
console.log("Native fee:", ethers.formatEther(quote.nativeFee), "BNB");

const tx = await adapter.send(
  sendParam,
  quote,
  signer.address,
  { value: quote.nativeFee }
);
console.log("Tx:", tx.hash);
await tx.wait();
console.log("Confirmed.");
console.log(`Track at: https://layerzeroscan.com/tx/${tx.hash}`);
```

### The setPeer pattern

EVM side:

```javascript
const adapter = await ethers.getContractAt("MolePinOFTAdapter", ADDR.bsc.adapter);
const targetEid = ADDR.tron.eid;
const targetAddrBytes32 = "0x000000000000000000000000" + ADDR.tron.oft.slice(2);

const tx = await adapter.setPeer(targetEid, targetAddrBytes32);
console.log("setPeer tx:", tx.hash);
await tx.wait();

// Verify
const peer = await adapter.peers(targetEid);
console.log("Peer set to:", peer);
```

Tron side (uses TronWeb):

```javascript
const TronWeb = require("tronweb");

const tronWeb = new TronWeb({
  fullHost: "https://api.trongrid.io",
  privateKey: process.env.TRON_PRIVATE_KEY
});

const tronOft = await tronWeb.contract().at(ADDR.tron.oftBase58);

const targetEid = ADDR.bsc.eid;
const targetAddrBytes32 = "0x000000000000000000000000" + ADDR.bsc.adapter.slice(2);

const tx = await tronOft.setPeer(targetEid, targetAddrBytes32).send({
  feeLimit: 100_000_000  // 100 TRX cap
});
console.log("Tron setPeer tx:", tx);
```

### The diagnostic readback pattern

```javascript
async function diagnose(contract, remoteEid) {
  // 1. Peer
  const peer = await contract.peers(remoteEid);
  console.log(`Peer for EID ${remoteEid}: ${peer}`);
  console.log(`  Set: ${peer !== ethers.ZeroHash}`);

  // 2. Send config
  const endpoint = await ethers.getContractAt(
    "ILayerZeroEndpointV2",
    await contract.endpoint()
  );
  
  const sendLib = await endpoint.getSendLibrary(contract.target, remoteEid);
  console.log(`Send library: ${sendLib}`);

  const configType = 2; // CONFIG_TYPE_ULN
  const rawConfig = await endpoint.getConfig(
    contract.target,
    sendLib,
    remoteEid,
    configType
  );
  
  // Decode UlnConfig
  const decoded = ethers.AbiCoder.defaultAbiCoder().decode(
    ["uint64", "uint8", "uint8", "uint8", "address[]", "address[]"],
    rawConfig
  );
  
  console.log("UlnConfig:", {
    confirmations: decoded[0],
    requiredDVNCount: decoded[1],
    optionalDVNCount: decoded[2],
    optionalDVNThreshold: decoded[3],
    requiredDVNs: decoded[4],
    optionalDVNs: decoded[5]
  });
}
```

This was the workhorse for understanding what was actually configured on each pathway.

## Script 12 specifically — the explicit setConfig

This script is documented in full because it produced the decisive evidence in [`04-the-tron-failure.md`](04-the-tron-failure.md):

```javascript
// scripts/12-set-config-polygon-for-tron.js
const { ethers } = require("hardhat");

async function main() {
  const POLYGON_LZ_LABS_DVN = "0x23de2fe932d9043291f870324b74f820e11dc81a";
  const SEND_LIB_POLYGON = "0x6c26c61a97006888ea9E4FA36584c7df57Cd9dA3";
  
  const oft = await ethers.getContractAt("MolePinOFT", ADDR.polygon.oft);
  const endpoint = await ethers.getContractAt(
    "ILayerZeroEndpointV2",
    ADDR.polygon.endpoint
  );

  // Encode ULN config for Tron pathway
  const ulnConfig = {
    confirmations: 5n,
    requiredDVNCount: 1,
    optionalDVNCount: 0,
    optionalDVNThreshold: 0,
    requiredDVNs: [POLYGON_LZ_LABS_DVN],
    optionalDVNs: []
  };

  const encoded = ethers.AbiCoder.defaultAbiCoder().encode(
    ["tuple(uint64,uint8,uint8,uint8,address[],address[])"],
    [[
      ulnConfig.confirmations,
      ulnConfig.requiredDVNCount,
      ulnConfig.optionalDVNCount,
      ulnConfig.optionalDVNThreshold,
      ulnConfig.requiredDVNs,
      ulnConfig.optionalDVNs
    ]]
  );

  console.log("Setting config Polygon → Tron with LZ Labs DVN explicitly...");
  
  const tx = await endpoint.setConfig(
    oft.target,
    SEND_LIB_POLYGON,
    [{ eid: ADDR.tron.eid, configType: 2, config: encoded }]
  );
  
  console.log("Set-config tx:", tx.hash);
  await tx.wait();
  console.log("Config set.");

  // Re-quote to see what the fee becomes
  const amountLD = ethers.parseEther("1");
  const sendParam = {
    dstEid: ADDR.tron.eid,
    to: ethers.zeroPadValue(ADDR.tron.oft, 32),
    amountLD,
    minAmountLD: amountLD,
    extraOptions: Options.newOptions().addExecutorLzReceiveOption(200_000n, 0).toHex(),
    composeMsg: "0x",
    oftCmd: "0x"
  };

  const quote = await oft.quoteSend(sendParam, false);
  console.log("Quote after explicit config:");
  console.log("  Native fee:", ethers.formatEther(quote.nativeFee), "MATIC");
}

main().catch(console.error);
```

The output:

```
Setting config Polygon → Tron with LZ Labs DVN explicitly...
Set-config tx: 0x3a8e21...
Config set.
Quote after explicit config:
  Native fee: 128.0 MATIC
```

128 MATIC ($46.38) for the same payload that costs $0.42 BSC → Polygon. This was the smoking gun.

## Helper: lib/lz-config.js

A reusable config module that grew during the deployment:

```javascript
// lib/lz-config.js
module.exports = {
  endpoints: {
    bsc:     "0x1a44076050125825900e736c501f859c50fE728c",
    polygon: "0x1a44076050125825900e736c501f859c50fE728c",
    tron:    "0x0Af59750D5dB5460E5d89E268C474d5F7407c061"
  },
  eids: {
    bsc: 30102, polygon: 30109, tron: 30420,
    ethereum: 30101, arbitrum: 30110, base: 30184,
    optimism: 30111, avalanche: 30106
  },
  dvns: {
    bsc: {
      lzLabs:     "0xfd6865c841c2d64565562fcc7e05e619a30615f0",
      googleCloud:"0x59719489f9a4ad57b54f3886e35aa64174c0d6e8"
    },
    polygon: {
      lzLabs: "0x23de2fe932d9043291f870324b74f820e11dc81a"
    },
    tron: {
      lzLabs: null  // resolve at runtime via metadata API
    }
  },
  sendLibs: {
    bsc:     "0x9F8C645f2D0b2159767Bd6E0839DE4BE49e823DE",
    polygon: "0x6c26c61a97006888ea9E4FA36584c7df57Cd9dA3"
  }
};
```

## Environment variables

The `.env` file required to run these scripts:

```
PRIVATE_KEY_BSC=0x...
PRIVATE_KEY_TRON=0x...
ALCHEMY_KEY=...
TRON_PRO_API_KEY=...
BSCSCAN_API_KEY=...
POLYGONSCAN_API_KEY=...
```

(Never commit `.env`. It's in `.gitignore`.)

---

**Previous:** [`A1-contract-addresses.md`](A1-contract-addresses.md)  
**Next:** [`A3-glossary.md`](A3-glossary.md)
