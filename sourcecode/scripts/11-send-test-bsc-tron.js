/**
 * 11-send-test-bsc-to-tron.js
 * ----------------------------
 * Reproduces the BSC -> Tron send that became our stuck-transaction evidence.
 *
 * Two real txs we sent (still INFLIGHT at time of writing):
 *   0xcd902d7c78f2c3916c1f89db77c054624f9e257e782e7204239f6bb378b38e23 (100 MP)
 *   0x08289a40e9fb4584bdc94ada7b27f0c62b74ea65e0d1e78ce8ffa37d858673b7 (1 MP)
 *
 * Both burned 0.018 BNB ($10.80) in fees and are still WAITING on the
 * LayerZero Labs DVN to commit the message on the Tron side. The Google
 * Cloud DVN never showed up (we don't think it serves Tron at all for
 * brand-new OApps).
 *
 * Lesson: don't trust "quote works = delivery works".
 */
const hre = require("hardhat");

const BSC_ADAPTER       = "0x8560428B750093e570497C9eD18B1D08eC176933";
const EID_TRON          = 30420;
const TRON_RECIPIENT_HEX = "0xc1c1c1c1c1c1c1c1c1c1c1c1c1c1c1c1c1c1c1c1"; // your Tron addr in hex

const AMOUNT_MOL = hre.ethers.parseUnits("1", 18); // try 1 MOL

async function main() {
  const [sender] = await hre.ethers.getSigners();
  const adapter = await hre.ethers.getContractAt("MolePinOFTAdapter", BSC_ADAPTER);

  // 1. Approve MOL spend
  const tokenAddr = await adapter.token();
  const token = await hre.ethers.getContractAt("IERC20", tokenAddr);
  let tx = await token.approve(BSC_ADAPTER, AMOUNT_MOL);
  await tx.wait();
  console.log("Approved MOL spend.");

  // 2. Build SendParam
  const recipientBytes32 = hre.ethers.zeroPadValue(TRON_RECIPIENT_HEX, 32);
  const sendParam = {
    dstEid:        EID_TRON,
    to:            recipientBytes32,
    amountLD:      AMOUNT_MOL,
    minAmountLD:   AMOUNT_MOL,
    extraOptions:  "0x", // could add lzReceiveOption for gas; '0x' uses defaults
    composeMsg:    "0x",
    oftCmd:        "0x",
  };

  // 3. Quote
  const quote = await adapter.quoteSend(sendParam, false);
  console.log("Quote nativeFee:", hre.ethers.formatEther(quote.nativeFee), "BNB");
  console.log("Quote lzTokenFee:", quote.lzTokenFee.toString());

  // 4. Send
  tx = await adapter.send(sendParam, quote, sender.address, { value: quote.nativeFee });
  console.log("send() tx:", tx.hash);
  const receipt = await tx.wait();
  console.log("Gas used:", receipt.gasUsed.toString());
  console.log("\nWatch on:");
  console.log(`  https://bscscan.com/tx/${tx.hash}`);
  console.log(`  https://layerzeroscan.com/tx/${tx.hash}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
