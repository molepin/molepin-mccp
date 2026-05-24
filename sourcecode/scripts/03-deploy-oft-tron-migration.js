/**
 * migrations/2_deploy_oft.js  (TronBox)
 * -------------------------------------
 * Tron deployment of MolePinOFT.
 *
 * Quirks we hit:
 *   - LayerZero V2 endpoint on Tron mainnet is at a DIFFERENT address than
 *     EVM chains:  0x0Af59750D5dB5460E5d89E268C474d5F7407c061
 *   - TronGrid public RPC sometimes returns stale energy estimates; bump
 *     feeLimit if you see "ENERGY_INSUFFICIENT" without obvious reason.
 *   - The deployed address is presented in two formats:
 *       Base58:  TP6V3D5jSxtskHutV4ansYuPUhs1SfACEk
 *       Hex   :  0x8FF9eF1A414ffE866A7F37cF56b431D9Dc18B2bD
 *     Tronscan shows Base58; EVM tooling (Foundry / Hardhat scripts) needs hex.
 */
const MolePinOFT = artifacts.require("MolePinOFT");

const LZ_ENDPOINT_TRON = "0x0Af59750D5dB5460E5d89E268C474d5F7407c061";

module.exports = async function (deployer) {
  await deployer.deploy(
    MolePinOFT,
    "MolePin",
    "MOL",
    LZ_ENDPOINT_TRON,
    deployer.address    // TronWeb uses Base58; TronBox converts under the hood
  );
  const oft = await MolePinOFT.deployed();
  console.log("MolePinOFT (Tron) deployed at:", oft.address);
  // Result (Base58): TP6V3D5jSxtskHutV4ansYuPUhs1SfACEk
};
