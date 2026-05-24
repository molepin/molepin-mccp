# A1. 컨트랙트 주소

이 부록은 모든 배포된 컨트랙트와 키 인프라 주소의 단일 정본 소스다.

## LayerZero V2 OFT 배포 (기존, 참고용)

### MolePin 토큰 컨트랙트

| 체인 | 컨트랙트 | 주소 |
|------|---------|------|
| BSC | MolePin BEP-20 (기존 토큰) | `0xa7438bCEbbcc966D76270f7A4b1c17e01064A34f` |
| BSC | MolePinOFTAdapter (락/언락) | `0x8560428B750093e570497C9eD18B1D08eC176933` |
| Polygon | MolePinOFT (민트/번) | `0xa7438bCEbbcc966D76270f7A4b1c17e01064A34f` |
| Tron | MolePinOFT (민트/번) Base58 | `TP6V3D5jSxtskHutV4ansYuPUhs1SfACEk` |
| Tron | MolePinOFT (민트/번) hex | `0x8FF9eF1A414ffE866A7F37cF56b431D9Dc18B2bD` |

### LayerZero V2 인프라 주소

| 체인 | 컴포넌트 | 주소 |
|------|---------|------|
| EVM (BSC, Polygon, ...) | EndpointV2 | `0x1a44076050125825900e736c501f859c50fE728c` |
| Tron | EndpointV2 | `0x0Af59750D5dB5460E5d89E268C474d5F7407c061` |
| BSC | LayerZero Labs DVN | `0xfd6865c841c2d64565562fcc7e05e619a30615f0` |
| BSC | Google Cloud DVN | `0x59719489f9a4ad57b54f3886e35aa64174c0d6e8` |
| Polygon | LayerZero Labs DVN | `0x23de2fe932d9043291f870324b74f820e11dc81a` |

### Endpoint ID

| 체인 | EID |
|------|-----|
| BSC | 30102 |
| Polygon | 30109 |
| Tron | 30420 |

## MOL 배포자 / 운영자 EOA

| 체인 | 주소 |
|------|------|
| EVM (BSC, Polygon) | `0xe146875c49F06AabC86f6CaF273c7858d988eEC8` |
| Tron | `TWWMXeL9kdotRtvhQjfNpERF11ZYHx9R2o` |

## MCCP 배포 (Phase 1, 메인넷 보류)

Phase 1 메인넷 출시 시 채워질 예정. 정본 주소는 저장소를 참조하라.

```
MCCPAdapter (BSC):        [TBD]
MCCPToken (Tron):         [TBD]
MCCPRelayer 서명자:        [TBD - HSM-backed]
```

## 추가 자원

- BscScan: https://bscscan.com/
- Polygonscan: https://polygonscan.com/
- Tronscan: https://tronscan.org/
- LayerZeroScan: https://layerzeroscan.com/
- LayerZero 메타데이터: https://metadata.layerzero-api.com/v1/metadata/experiment/ofts/list
