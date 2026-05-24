# 03. Peer 및 DVN 설정

컨트랙트를 배포한 후, LayerZero V2는 각 (source, destination) 쌍에 대해 **명시적 peer 선언**과 **DVN 선택**을 요구한다. 우리는 전체 메시를 와이어링했다: BSC↔Polygon, BSC↔Tron, Polygon↔Tron — 총 6개 방향 쌍.

## Endpoint ID

| 체인 | EID |
|------|-----|
| BSC | 30102 |
| Polygon | 30109 |
| Tron | 30420 |

## Peer 와이어링

각 OApp는 다른 체인의 어떤 주소가 자신과 통신할 권한이 있는지 알아야 한다. `setPeer(eid, peerAddressAsBytes32)`를 통해 설정한다.

예시 (BSC 어댑터에서 Polygon OFT와 통신할 수 있도록):

```js
await adapter.setPeer(
  30109,                                                                          // Polygon EID
  ethers.zeroPadValue("0xa7438bCEbbcc966D76270f7A4b1c17e01064A34f", 32)         // Polygon OFT addr
);
```

각 양방향 쌍은 양쪽에서 모두 설정되어야 한다. 한 쪽만 설정하면 메시지가 거부된다.

## DVN 설정

각 (src, dst) 경로에 대해 다음을 설정한다:

- **Required DVN 집합** — 메시지를 검증해야 하는 DVN 목록
- **Optional DVN 집합 + threshold** — 선택적 DVN과 필요한 최소 수
- **Block confirmation depth** — DVN이 커밋하기 전 기다리는 블록 수
- **Executor 주소** — 목적지에서 lzReceive를 제출하는 자

### 우리가 BSC 경로에 설정한 DVN

**Required DVN 집합**:
- LayerZero Labs: `0xfd6865c841c2d64565562fcc7e05e619a30615f0`
- Google Cloud: `0x59719489f9a4ad57b54f3886e35aa64174c0d6e8`

**Confirmation depth**: 프로덕션 경로용 15 블록

### Polygon DVN

- LayerZero Labs: `0x23de2fe932d9043291f870324b74f820e11dc81a`

### Tron DVN

여기서 일이 흥미로워진다. Tron에 대해 LayerZero Labs DVN은 존재하지만, Google Cloud DVN은 **새로운 OApp에 대해 배포되지 않는다**. 우리가 메인넷에서 발견한 핵심 사실이다.

## setConfig 패턴

DVN 변경을 위해 EndpointV2의 `setConfig` 함수를 호출한다:

```js
const config = {
  confirmations: 15,
  requiredDVNCount: 2,
  optionalDVNCount: 0,
  optionalDVNThreshold: 0,
  requiredDVNs: [LZ_LABS_DVN, GOOGLE_CLOUD_DVN],
  optionalDVNs: [],
};

await endpoint.setConfig(
  oappAddress,
  sendLibAddress,
  [{ eid: 30109, configType: 2 /* ULN_CONFIG */, config: encodedConfig }]
);
```

이것은 LayerZero가 권장하는 패턴을 따른다. 이국적이지 않다. BSC↔Polygon에서는 완벽하게 작동했다. **모든 Tron 바운드 경로에서는 작동하지 않았다.**

## 검증

설정 후 항상 확인하라:

```js
// peer 확인
const peer = await adapter.peers(30420);  // Tron EID
console.log("Tron peer:", peer);  // 0x...로 시작하는 padded address

// DVN 확인
const sendLib = await endpoint.getSendLibrary(adapter, 30420);
const ulnConfig = await endpoint.getConfig(adapter, sendLib, 30420, 2);
const decoded = decodeUlnConfig(ulnConfig);
console.log("DVNs:", decoded.requiredDVNs);
```

설정이 올바른지 확인하는 것은 보낸 트랜잭션이 멈추지 않는 것을 보장하지 않는다 — DVN이 실제로 메시지를 커밋할지 여부는 별개의 문제이며, 우리가 직접 통제할 수 없다.

## 다음

[04. Tron 실패](./04-the-tron-failure.md) — 이러한 모든 설정이 올바른 후 발생한 일.
