# 04 — Tron 실패 사례

이 문서가 전체 방향 전환을 정당화했습니다. 정확한 트랜잭션, 정확한 시간, 정확한 증상을 기록합니다.

## Test 1 — BSC → Tron, 100 MP

첫 실전 cross-chain 전송:

```javascript
// scripts/08-send-bsc-to-tron.js
const amount = ethers.parseEther("100");
const dstEid = 30420; // Tron

const sendParam = {
  dstEid,
  to: ethers.zeroPadValue(tronRecipientHex, 32),
  amountLD: amount,
  minAmountLD: amount,
  extraOptions: Options.newOptions()
    .addExecutorLzReceiveOption(200_000, 0)
    .toHex(),
  composeMsg: "0x",
  oftCmd: "0x"
};

const quote = await adapter.quoteSend(sendParam, false);
console.log("Native fee:", ethers.formatEther(quote.nativeFee), "BNB");

const tx = await adapter.send(sendParam, quote, deployer.address, { value: quote.nativeFee });
```

견적 결과: **0.018 BNB (~$10.80)**.

이 수수료부터 이미 경계 신호였습니다 — BSC → Polygon은 $0.40대 견적을 보았기에 — 그러나 첫 cross-chain delivery 확인을 위해 수용했습니다.

트랜잭션 제출:

```
TX:    0xcd902d7c78f2c3916c1f89db77c054624f9e257e782e7204239f6bb378b38e23
Chain: BSC mainnet
Cost:  0.018 BNB ($10.80) native fee + ~0.0005 BNB gas
Status (BSC side): SUCCESS — MP 잠금 완료, OFTSent 이벤트 발생
```

LayerZeroScan에서 메시지 포착:

```
Source TX: confirmed
DVN: LayerZero Labs → WAITING
Status: INFLIGHT
```

기다렸습니다.

## Test 2 — 더 작은 금액, 동일 pathway

30분 동안 아무 변동이 없어, rate limit이나 amount 관련 이슈일 가능성에 대비해 1 MP로 다시 시도:

```
TX:    0x08289a40e9fb4584bdc94ada7b27f0c62b74ea65e0d1e78ce8ffa37d858673b7
Chain: BSC mainnet
Status: INFLIGHT (LZ Labs DVN: WAITING)
```

동일한 증상. 동일한 DVN 상태.

**5시간 후: 여전히 INFLIGHT. 여전히 WAITING.**

대조적으로, 다음 테스트(BSC → Polygon)는 1분 이내에 delivery 되었습니다.

## Test 3 — BSC → Polygon 통제 실험

Adapter나 BSC endpoint 문제 가능성을 배제하기 위해 동일 코드를 Polygon 대상으로 실행:

```javascript
// scripts/09-send-bsc-to-polygon.js
const dstEid = 30109; // Polygon
// ... same sendParam shape
```

견적 결과: **0.0001 BNB (~$0.06)**. Tron 견적보다 두 자릿수 더 저렴.

트랜잭션:

```
TX:    0xc4f9777905adc13c01244832dd09b0d702aa3e9d7f7b415eb440515dcc337099
Chain: BSC mainnet
Cost:  0.0001 BNB ($0.06) native fee + gas
Status (BSC side): SUCCESS
Status (Polygon side): DELIVERED in 58 seconds
DVN: LayerZero Labs → SUCCEEDED
     Google Cloud → SUCCEEDED
```

Polygon 도착 주소에 1 MP 민트 확인.

이로써 다음이 증명됨:

- 우리 Adapter 컨트랙트는 정상 작동
- 우리 peer 설정은 정상
- BSC endpoint와 SendLib는 정상
- LZ Labs DVN은 BSC → Polygon을 적극적으로 서비스함

BSC → Polygon (작동)과 BSC → Tron (정지) 사이의 유일한 의미 있는 차이는 **목적지 체인**.

## Test 4 — Polygon → Tron 명시적 DVN setConfig 후

Tron pathway가 단순히 명시적 설정이 필요할 뿐(기본값에 의존하지 않고)이라는 가설. `12-set-config-polygon-for-tron.js`를 작성하여 Polygon 쪽 send config를 Tron pathway에 명시적으로 설정:

```javascript
const ulnConfig = {
  confirmations: 5n,
  requiredDVNCount: 1,
  optionalDVNCount: 0,
  optionalDVNThreshold: 0,
  requiredDVNs: [POLYGON_LZ_LABS_DVN],
  optionalDVNs: []
};

await endpoint.setConfig(polygonOftAddr, sendLibAddress, [
  { eid: 30420, configType: 2, config: encodedUln }
]);
```

트랜잭션 성공. `getConfig`로 설정 검증 완료.

그런 다음 Polygon → Tron 견적 요청:

```
Quote: 128 MATIC (~$46.38) — 동일한 1 MP payload에 대해
```

**BSC → Polygon 수수료의 760배.**

이것이 결정적 증거였습니다. 문서로는 Tron 지원이 명시되어 있고 DVN을 명시적으로 설정했음에도, protocol이 합리적인 사용자가 결코 지불하지 않을 만큼 높은 수수료를 반환했습니다. 이는 DVN이 계약상 설정되어 있더라도 **Tron pathway 서비스를 경제적으로 거부하는 것**으로 해석됩니다.

Polygon → Tron 트랜잭션은 제출하지 않았습니다.

## LayerZeroScan에서 본 실패의 모습

정체된 두 BSC → Tron 메시지에 대해 LayerZeroScan은 다음을 표시:

```
┌──────────────────────────────────────┐
│ Status: INFLIGHT (>5 hours)          │
├──────────────────────────────────────┤
│ Source                               │
│   BSC mainnet                        │
│   TX 0xcd902d7c... ✓                 │
│   Confirmed in block ✓               │
├──────────────────────────────────────┤
│ Verification                         │
│   LayerZero Labs DVN: WAITING        │
│   (no SUCCEEDED, no FAILED)          │
├──────────────────────────────────────┤
│ Destination                          │
│   Tron mainnet                       │
│   No tx (waiting for verification)   │
└──────────────────────────────────────┘
```

대조적으로 BSC → Polygon 화면:

```
┌──────────────────────────────────────┐
│ Status: DELIVERED (58 seconds)       │
├──────────────────────────────────────┤
│ LayerZero Labs DVN: SUCCEEDED ✓      │
│ Google Cloud DVN: SUCCEEDED ✓        │
│ Destination TX confirmed ✓           │
└──────────────────────────────────────┘
```

패턴은 명확합니다. DVN이 failed 상태인 게 아닙니다. 단지 **처리하지 않고 있을 뿐**입니다.

## 잃은 것

- BSC Adapter에 **101 MP가 잠긴 채 현재 접근 불가** (잠금은 발생했으나 목적지 mint가 발생하지 않음). LayerZero V2 Endpoint의 `nilify`/`burn` admin 함수, 또는 Adapter v2 emergency withdraw로 회수 가능 (둘 다 검토함).
- 0.018 + 0.018 = 0.036 BNB (~$21.60) protocol에 지불한 native fee.
- 결코 오지 않은 delivery를 기다린 수 시간.

## 얻은 것

- LayerZero의 BSC↔Tron pathway가 우리 규모의 신규 OApp에 대해 **운영상 작동하지 않는다**는, 문서가 무엇을 말하든 관계없는 높은 확신의 경험적 증거.
- 누구나 재현 가능한 구체적 테스트 케이스.
- 이 pathway를 production에 의존할 수 없다는 명확한 이해.

---

**이전:** [`03-peer-and-dvn-setup.md`](../../docs/03-peer-and-dvn-setup.md)  
**다음:** [`05-hypothesis-testing.md`](05-hypothesis-testing.md)
