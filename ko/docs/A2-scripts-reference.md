# A2 — 스크립트 참조

LayerZero 배포 작업 중 사용한 Hardhat / TronBox 스크립트와 각각의 간략한 설명. 전체 소스 파일은 `sourcecode/scripts/`에 있다.

## scripts 디렉토리

```
scripts/
├── 01-deploy-bsc-adapter.js     # BSC에 MolePinOFTAdapter 배포
├── 02-deploy-tron-oft.js        # Tron에 MolePinOFT 배포 (TronBox 사용)
├── 03-setpeer-bsc-tron.js       # BSC↔Tron peer 설정
├── 04-quote-and-send.js         # 테스트 전송 quote 후 send
├── 05-check-pathway-status.js   # 진단용 peer + getConfig 읽기
├── 06-deploy-polygon-oft.js     # Polygon에 MolePinOFT 배포
├── 07-setpeer-polygon.js        # BSC↔Polygon peer 설정
├── 08-send-bsc-to-tron.js       # 프로덕션 송신 BSC → Tron
├── 09-send-bsc-to-polygon.js    # 프로덕션 송신 BSC → Polygon (성공)
├── 10-setpeer-polygon-tron.js   # Polygon↔Tron peer 설정
├── 11-send-polygon-to-tron.js   # Polygon → Tron (760× 수수료 드러남)
└── 12-set-config-polygon-for-tron.js  # 명시적 DVN 설정 시도
```

## 공통 패턴

### 배포 컨텍스트 로딩

대부분의 스크립트가 공유하는 헤더:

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

### quote-and-send 패턴 (가장 자주 쓰인 스크립트 본체)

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

### setPeer 패턴

EVM 측:

```javascript
const adapter = await ethers.getContractAt("MolePinOFTAdapter", ADDR.bsc.adapter);
const targetEid = ADDR.tron.eid;
const targetAddrBytes32 = "0x000000000000000000000000" + ADDR.tron.oft.slice(2);

const tx = await adapter.setPeer(targetEid, targetAddrBytes32);
console.log("setPeer tx:", tx.hash);
await tx.wait();

// 검증
const peer = await adapter.peers(targetEid);
console.log("Peer set to:", peer);
```

Tron 측 (TronWeb 사용):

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

### 진단용 readback 패턴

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
  
  // UlnConfig 디코딩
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

이 함수가 각 경로에 실제로 무엇이 설정되었는지 이해하기 위한 핵심 도구였다.

## Script 12 — 명시적 setConfig

이 스크립트는 [`04-the-tron-failure.md`](04-the-tron-failure.md)의 결정적 증거를 만들어냈기 때문에 전체를 그대로 문서화한다:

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

  // Tron 경로용 ULN config 인코딩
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

  // 수수료가 어떻게 되는지 다시 quote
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

출력:

```
Setting config Polygon → Tron with LZ Labs DVN explicitly...
Set-config tx: 0x3a8e21...
Config set.
Quote after explicit config:
  Native fee: 128.0 MATIC
```

BSC → Polygon에서 $0.42인 동일한 페이로드가 128 MATIC ($46.38). 이게 결정적 증거였다.

## 헬퍼: lib/lz-config.js

배포 작업 중 자라난 재사용 가능한 config 모듈:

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
      lzLabs: null  // 런타임에 metadata API로 해석
    }
  },
  sendLibs: {
    bsc:     "0x9F8C645f2D0b2159767Bd6E0839DE4BE49e823DE",
    polygon: "0x6c26c61a97006888ea9E4FA36584c7df57Cd9dA3"
  }
};
```

## 환경 변수

이 스크립트들을 실행하기 위해 필요한 `.env` 파일:

```
PRIVATE_KEY_BSC=0x...
PRIVATE_KEY_TRON=0x...
ALCHEMY_KEY=...
TRON_PRO_API_KEY=...
BSCSCAN_API_KEY=...
POLYGONSCAN_API_KEY=...
```

(`.env`는 절대 커밋하지 말 것. `.gitignore`에 들어 있다.)

---

**이전:** [`A1-contract-addresses.md`](A1-contract-addresses.md)  
**다음:** [`A3-glossary.md`](A3-glossary.md)
