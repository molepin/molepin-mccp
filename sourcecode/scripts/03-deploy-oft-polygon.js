/**
 * 03-deploy-oft-polygon.js
 * ------------------------
 * Deploys MolePinOFT on Polygon mainnet (mint/burn pattern).
 *
 * Note: Polygon deployment landed at the same address as the BSC token
 * (0xa7438bCEbbcc966D76270f7A4b1c17e01064A34f) because we used the same
 * deployer EOA with matching nonce. This is intentional — it's a vanity
 * coincidence that simplifies cross-chain UI lookups.
 */
const hre = require("hardhat");

const LZ_ENDPOINT_POLYGON = "0x1a44076050125825900e736c501f859c50fE728c";

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log("Deployer:", deployer.address);

  const Factory = await hre.ethers.getContractFactory("MolePinOFT");
  const oft = await Factory.deploy(
    "MolePin",
    "MOL",
    LZ_ENDPOINT_POLYGON,
    deployer.address
  );
  await oft.waitForDeployment();
  const addr = await oft.getAddress();
  console.log("MolePinOFT (Polygon) deployed at:", addr);
  console.log("Verify:");
  console.log(`npx hardhat verify --network polygon ${addr} "MolePin" "MOL" ${LZ_ENDPOINT_POLYGON} ${deployer.address}`);

  // Result: 0xa7438bCEbbcc966D76270f7A4b1c17e01064A34f
}

main().catch((e) => { console.error(e); process.exit(1); });
