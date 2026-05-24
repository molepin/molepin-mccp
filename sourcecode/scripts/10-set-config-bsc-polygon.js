/**
 * 10-set-config-bsc-to-polygon.js
 * --------------------------------
 * Sets the send-side ULN (Ultra Light Node) config on the BSC EndpointV2
 * for messages destined for Polygon.
 *
 * What this configures:
 *   - confirmations: how many BSC block confirmations the DVN waits for
 *   - requiredDVNs:  must-sign DVN set (LayerZero Labs + Google Cloud)
 *   - optionalDVNs:  may-sign DVN set
 *   - optionalDVNThreshold: how many optional DVNs must sign
 *
 * We learned the hard way that the Tron pathway is configured similarly
 * (just with different DVN addresses), but the LZ-Labs DVN simply does
 * not commit messages on Tron for new OApps — see docs/04-the-tron-failure.md.
 */
const hre = require("hardhat");

const BSC_ENDPOINT_V2 = "0x1a44076050125825900e736c501f859c50fE728c";
const BSC_SEND_ULN302 = "0x3c2269811836af69497E5F486A85D7316753cf62"; // verify on LayerZero docs
const BSC_ADAPTER     = "0x8560428B750093e570497C9eD18B1D08eC176933";

const EID_POLYGON     = 30109;

// DVN addresses (BSC):
const DVN_LZ_LABS_BSC = "0xfd6865c841c2d64565562fcc7e05e619a30615f0";
const DVN_GOOGLE_BSC  = "0x59719489f9a4ad57b54f3886e35aa64174c0d6e8";

// config types
const CONFIG_TYPE_EXECUTOR = 1;
const CONFIG_TYPE_ULN      = 2;

async function main() {
  const endpoint = await hre.ethers.getContractAt(
    "ILayerZeroEndpointV2",
    BSC_ENDPOINT_V2
  );

  // ULN config struct (see ULN302 ABI)
  // Encoded with abi.encode((uint64, uint8, uint8, uint8, address[], address[]))
  const ulnConfig = {
    confirmations:         15n,
    requiredDVNCount:      2,
    optionalDVNCount:      0,
    optionalDVNThreshold:  0,
    requiredDVNs:          [DVN_LZ_LABS_BSC, DVN_GOOGLE_BSC].sort(),
    optionalDVNs:          [],
  };

  const ulnConfigEncoded = hre.ethers.AbiCoder.defaultAbiCoder().encode(
    ["tuple(uint64 confirmations,uint8 requiredDVNCount,uint8 optionalDVNCount,uint8 optionalDVNThreshold,address[] requiredDVNs,address[] optionalDVNs)"],
    [ulnConfig]
  );

  const setConfigParam = [{
    eid:        EID_POLYGON,
    configType: CONFIG_TYPE_ULN,
    config:     ulnConfigEncoded,
  }];

  const tx = await endpoint.setConfig(BSC_ADAPTER, BSC_SEND_ULN302, setConfigParam);
  console.log("setConfig tx:", tx.hash);
  await tx.wait();
  console.log("Configured BSC -> Polygon DVN.");
}

main().catch((e) => { console.error(e); process.exit(1); });
