# 02. LayerZero V2 OFT 배포 워크스루

MCCP를 설계하기 전에, 우리는 LayerZero V2 OFT 컨트랙트를 세 체인 (BSC, Polygon, Tron)에 배포했다. 이 문서는 우리가 한 일을 순서대로, 누구든지 재현 가능하도록 정확히 기록한다.

## 배포된 컨트랙트

| 체인 | 컨트랙트 | 주소 |
|------|---------|------|
| BSC | MolePin BEP-20 (기존) | `0xa7438bCEbbcc966D76270f7A4b1c17e01064A34f` |
| BSC | MolePinOFTAdapter | `0x8560428B750093e570497C9eD18B1D08eC176933` |
| Polygon | MolePinOFT | `0xa7438bCEbbcc966D76270f7A4b1c17e01064A34f` |
| Tron (Base58) | MolePinOFT | `TP6V3D5jSxtskHutV4ansYuPUhs1SfACEk` |
| Tron (hex) | MolePinOFT | `0x8FF9eF1A414ffE866A7F37cF56b431D9Dc18B2bD` |

세 컨트랙트 모두 각각의 블록 익스플로러 (BscScan, Polygonscan, Tronscan)에서 검증되었다.

## 도구

- **EVM 배포**: Hardhat + `@layerzerolabs/toolbox-hardhat`
- **Tron 배포**: TronBox (TronWeb 기반)
- **LayerZero V2 EndpointV2 주소**:
  - EVM: `0x1a44076050125825900e736c501f859c50fE728c`
  - Tron: `0x0Af59750D5dB5460E5d89E268C474d5F7407c061` (별개!)

## 패턴

두 가지 OFT 패턴이 있다:

1. **Lock-and-mint (OFTAdapter)**: 토큰이 이미 존재하는 홈 체인에서 사용. `send()`는 토큰을 어댑터로 락한다. `receive()`는 락된 토큰을 풀어준다. BSC에서 사용했다 — MOL BEP-20이 이미 존재하기 때문이다.

2. **Mint-and-burn (OFT)**: 토큰을 새로 만드는 원격 체인에서 사용. `send()`는 토큰을 번한다. `receive()`는 토큰을 민트한다. Polygon과 Tron에서 사용했다.

불변식: 모든 원격 체인의 `totalSupply` 합이 BSC 어댑터의 `balanceOf` (락된 MOL)와 같아야 한다.

## 배포 스크립트

핵심 스크립트:

- `02-deploy-adapter-bsc.js` — BSC에 MolePinOFTAdapter 배포
- `03-deploy-oft-polygon.js` — Polygon에 MolePinOFT 배포
- `migrations/2_deploy_oft.js` — TronBox로 Tron에 MolePinOFT 배포 (TronBox 형식)

## 의도된 함정

- **Tron의 LZ V2 endpoint는 EVM과 다른 주소**다. 명백해 보이지만, 우리는 처음에 EVM 주소를 사용했고 배포가 실패했다.
- **Tron 주소는 두 가지 형식으로 표시**된다: Tronscan/UI용 Base58 (T...), EVM 도구용 hex 형식. 같은 주소를 가리키지만, 어떤 곳에서 어느 것을 사용해야 하는지 알아야 한다.
- **TronBox는 0.8.22 컴파일이 까다롭다**. `tronbox.js`에서 컴파일러 버전을 명시적으로 설정해야 한다.
- **Energy/bandwidth가 사전 지불 리소스다**. 배포 전에 스테이킹하거나 TRX를 직접 지불해야 한다.

## 검증

```bash
# BSC
npx hardhat verify --network bsc 0x8560428B750093e570497C9eD18B1D08eC176933 \
  0xa7438bCEbbcc966D76270f7A4b1c17e01064A34f \
  0x1a44076050125825900e736c501f859c50fE728c \
  0xe146875c49F06AabC86f6CaF273c7858d988eEC8

# Polygon — 같은 패턴, 다른 네트워크
npx hardhat verify --network polygon 0xa7438bCEbbcc966D76270f7A4b1c17e01064A34f \
  "MolePin" "MOL" \
  0x1a44076050125825900e736c501f859c50fE728c \
  0xe146875c49F06AabC86f6CaF273c7858d988eEC8

# Tron — Tronscan의 검증 UI 사용 (자동화 도구 부족)
```

## 다음

[03. Peer 및 DVN 설정](./03-peer-and-dvn-setup.md) — 컨트랙트 배포 후 peer 와이어링 및 DVN 설정.
