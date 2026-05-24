/**
 * 04-set-peer-bsc-to-polygon.js
 * -----------------------------
 * Wires the BSC adapter to recognize the Polygon OFT as its peer.
 * Repeat in mirror direction (Polygon -> BSC) and for every (src, dst) pair
 * you want enabled in the mesh.
 *
 * Mesh we wired: BSC <-> Polygon, BSC <-> Tron, Polygon <-> Tron (all 6 directions).
 *
 * `setPeer(eid, peerBytes32)` is the LayerZero V2 way of saying:
 * "I trust messages from the contract at `peerBytes32` on chain with EID `eid`."
 */
const hre = require("hardhat");

// LayerZero V2 EIDs
const EID_BSC     = 30102;
const EID_POLYGON = 30109;
const EID_TRON    = 30420;

// Our deployed contracts
const BSC_ADAPTER     = "0x8560428B750093e570497C9eD18B1D08eC176933";
const POLYGON_OFT     = "0xa7438bCEbbcc966D76270f7A4b1c17e01064A34f";
const TRON_OFT_HEX    = "0x8FF9eF1A414ffE866A7F37cF56b431D9Dc18B2bD"; // Tron addr in hex

function addrToBytes32(addr) {
  return hre.ethers.zeroPadValue(addr, 32);
}

async function main() {
  const adapter = await hre.ethers.getContractAt("MolePinOFTAdapter", BSC_ADAPTER);

  // BSC adapter -> Polygon OFT
  let tx = await adapter.setPeer(EID_POLYGON, addrToBytes32(POLYGON_OFT));
  console.log("setPeer Polygon tx:", tx.hash);
  await tx.wait();

  // BSC adapter -> Tron OFT
  tx = await adapter.setPeer(EID_TRON, addrToBytes32(TRON_OFT_HEX));
  console.log("setPeer Tron tx:", tx.hash);
  await tx.wait();

  console.log("Peers wired from BSC. Now run the mirror scripts on Polygon and Tron.");
}

main().catch((e) => { console.error(e); process.exit(1); });
