# 06. 증거 및 데이터

이 문서는 다른 모든 문서의 주장을 뒷받침하는 원시 사실을 통합한다. 어떤 것도 일화가 아니다 — 모든 것은 블록 익스플로러나 LayerZeroScan에서 검증 가능하다.

## 1. 멈춘 트랜잭션 (BSC → Tron)

### 트랜잭션 1

```
해시:     0xcd902d7c78f2c3916c1f89db77c054624f9e257e782e7204239f6bb378b38e23
From:     0xe146875c49F06AabC86f6CaF273c7858d988eEC8
To:       0x8560428B750093e570497C9eD18B1D08eC176933  (MolePinOFTAdapter)
Value:    100 MOL
수수료:    0.018 BNB ($10.80 기록 시점)
BscScan:  채굴됨, 성공
LZScan:   INFLIGHT
          LayerZero Labs DVN: WAITING
          Google Cloud DVN: 표시되지 않음
경과 시간: 작성 시점 5시간 이상
```

### 트랜잭션 2

```
해시:     0x08289a40e9fb4584bdc94ada7b27f0c62b74ea65e0d1e78ce8ffa37d858673b7
From:     0xe146875c49F06AabC86f6CaF273c7858d988eEC8
To:       0x8560428B750093e570497C9eD18B1D08eC176933  (MolePinOFTAdapter)
Value:    1 MOL
수수료:    0.018 BNB ($10.80)
LZScan:   INFLIGHT (동일한 DVN 상태)
경과 시간: 작성 시점 5시간 이상
```

**합계 영향**: 101 MOL이 BSC 어댑터에 락됨. 0.036 BNB ($21.60) 수수료가 전달 없이 지출됨. 두 트랜잭션 모두 BscScan에서 성공한 것으로 보인다 — 그러나 LayerZero 메시지 계층에서 멈춘 상태이며 자동 복구 메커니즘이 없다.

## 2. 성공한 트랜잭션 (BSC → Polygon)

```
해시:     0xc4f9777905adc13c01244832dd09b0d702aa3e9d7f7b415eb440515dcc337099
Value:    1 MOL
수수료:    0.0001 BNB ($0.06)
LZScan:   DELIVERED
          LayerZero Labs DVN: SUCCEEDED
          Google Cloud DVN: SUCCEEDED
End-to-end 시간: 58초
```

이것은 같은 사용자, 같은 어댑터, 같은 LayerZero 인프라가 BSC↔Polygon 경로에서 완벽하게 작동함을 보여준다. 변수는 목적지 체인 (Tron)뿐이다.

## 3. 비용 비교

| 경로            | 견적/지불 수수료   | USD     | 시간      | 결과    |
|----------------|------------------|---------|-----------|---------|
| BSC → Polygon  | 0.0001 BNB       | $0.06   | 58초      | OK      |
| Polygon → BSC  | ~0.04 MATIC      | $0.05   | ~1분      | OK      |
| BSC → Tron     | 0.018 BNB        | $10.80  | INFLIGHT  | 실패    |
| Polygon → Tron | 128 MATIC (견적) | $46.38  | (보내지 않음) | 실패    |

**비율**:
- BSC → Tron : BSC → Polygon = **180×**
- Polygon → Tron : BSC → Polygon = **760×**

이러한 비율은 가스 비용을 반영하지 않는다 (Tron은 합리적으로 저렴하다). DVN-설정 수수료를 반영한다 — 그리고 이는 DVN이 우리가 사용하기를 원하지 않는 경로의 신호다.

## 4. 대조: Ethena ENA on TON

LayerZero 메타데이터 API는 다음을 보여준다 (확인할 때 자체 확인):

```
GET https://metadata.layerzero-api.com/v1/metadata/experiment/ofts/list
```

여기서 ENA (Ethena)는 TON에 `0x0f87d442...`로 나열되어 있으며, 검증 가능한 전달과 함께 100M+ ENA TVL을 가진다. 같은 LayerZero V2 프로토콜이다. 다른 결과다.

**차이점**: ENA의 메시지 수수료가 DVN 운영을 정당화한다. 우리의 (현재) 메시지 수수료는 그렇지 않다. 이것은 메커니즘 결함이 아니라 시장 결과다 — 하지만 **새로운 OApp이 LayerZero에서 마주하는 상황은 그것이다**.

## 5. 컨트랙트 검증 링크

모두 공개되어 있다:

- BscScan, BSC OFTAdapter:
  https://bscscan.com/address/0x8560428B750093e570497C9eD18B1D08eC176933#code
- Polygonscan, Polygon OFT:
  https://polygonscan.com/address/0xa7438bCEbbcc966D76270f7A4b1c17e01064A34f#code
- Tronscan, Tron OFT (Base58):
  https://tronscan.org/#/contract/TP6V3D5jSxtskHutV4ansYuPUhs1SfACEk/code
- LayerZeroScan, 모든 BSC ↔ * 트랜잭션:
  https://layerzeroscan.com/oapp/0x8560428B750093e570497C9eD18B1D08eC176933

이러한 링크는 항상 최신이다 — 이 문서는 시간이 지남에 따라 오래될 수 있지만 원시 데이터는 그렇지 않다.

## 6. 자체 재현 방법

LayerZero V2 OFT 배포를 직접 보고 싶다면:

1. 우리 컨트랙트 주소를 BscScan, Polygonscan, Tronscan에 입력
2. **Read Contract** 함수 사용 — peer 와이어링과 totalSupply 확인 가능
3. 우리 트랜잭션 해시를 LayerZeroScan에 입력 — INFLIGHT vs. DELIVERED 상태 확인 가능
4. 자체 트랜잭션 발송 — 우리는 우리 어댑터를 잠그지 않았으므로, 누구든지 1 wei 테스트 트랜잭션을 통해 자체 경험할 수 있다

데이터는 공개되어 있다. 이 문서는 합성일 뿐이다.

## 다음

- [04. Tron 실패](./04-the-tron-failure.md) — 이 데이터의 서사적 설명
- [05. 가설 테스트](./05-hypothesis-testing.md) — 8가지 가설을 어떻게 테스트했는지
- [09. 단일 프로토콜이 맞지 않는 이유](./09-why-no-single-protocol-fits.md) — 더 큰 환경
