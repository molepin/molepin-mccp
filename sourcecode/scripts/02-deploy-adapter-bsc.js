/**
 * 02-deploy-adapter-bsc.js
 * ------------------------
 * Deploys MolePinOFTAdapter on BSC mainnet.
 *
 * Pre-requisites:
 *   1. MolePin BEP-20 already deployed at MOLEPIN_TOKEN
 *   2. PRIVATE_KEY set in .env
 *   3. BNB balance on the deployer for gas
 *
 * After deploy: run `npx hardhat verify --network bsc <adapter-addr> ...`
 */
const hre = require("hardhat");

const MOLEPIN_TOKEN = "0xa7438bCEbbcc966D76270f7A4b1c17e01064A34f"; // BSC BEP-20
const LZ_ENDPOINT_BSC = "0x1a44076050125825900e736c501f859c50fE728c";

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log("Deployer:", deployer.address);
  console.log("Balance: ", (await hre.ethers.provider.getBalance(deployer.address)).toString(), "wei");

  const Factory = await hre.ethers.getContractFactory("MolePinOFTAdapter");
  const adapter = await Factory.deploy(
    MOLEPIN_TOKEN,
    LZ_ENDPOINT_BSC,
    deployer.address // delegate = deployer initially; transfer later
  );
  await adapter.waitForDeployment();

  const addr = await adapter.getAddress();
  console.log("MolePinOFTAdapter deployed at:", addr);
  console.log("\nVerify with:");
  console.log(
    `npx hardhat verify --network bsc ${addr} ${MOLEPIN_TOKEN} ${LZ_ENDPOINT_BSC} ${deployer.address}`
  );

  // Result we got: 0x8560428B750093e570497C9eD18B1D08eC176933
}

main().catch((e) => { console.error(e); process.exit(1); });
