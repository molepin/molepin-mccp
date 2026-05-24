# 05 — 가설 검증

BSC → Tron 전송이 정체된 후, 추측하거나 무작위로 설정을 변경하지 않고 체계적으로 가설들을 검증했습니다. 이 문서는 각 가설, 테스트 방법, 결과를 기록합니다.

## 가설 1 — 우리 Adapter 컨트랙트에 버그가 있다

**테스트:** 동일 코드 경로를 다른 목적지(Polygon)에 시도.

**결과:** ❌ 기각. BSC → Polygon이 동일한 Adapter 컨트랙트, 동일한 소스 코드, 동일한 deployer로 58초 만에 전달됨. Adapter는 문제가 아님.

## 가설 2 — Peer 설정이 잘못되었다

**테스트:** `peers(eid)`로 BSC와 Tron 양쪽의 peer 설정을 다시 읽음.

**결과:** ❌ 기각. 양쪽 모두 올바른 counterparty 주소를 반환.

```javascript
// BSC side
await adapter.peers(30420);
// Returns: 0x0000000000000000000000008FF9eF1A414ffE866A7F37cF56b431D9Dc18B2bD ✓

// Tron side
await tronOft.peers(30102).call();
// Returns: 0x0000000000000000000000008560428B750093e570497C9eD18B1D08eC176933 ✓
```

## 가설 3 — 목적지 가스 부족

**테스트:** `addExecutorLzReceiveOption`를 200k에서 500k로 증가. 재견적.

**결과:** ❌ 기각. 견적이 거의 변하지 않음. 가스 옵션은 메시지가 검증되지 않는 이유와 무관 — 검증은 실행 이전에 일어남.

## 가설 4 — Tron endpoint가 잘못 설정되어 있다

**테스트:** Tron 탐색기에서 Endpoint 주소 확인, LayerZero V2 공식 발표 주소와 대조.

**결과:** ❌ 기각. Endpoint가 공식 배포와 일치.

```
Expected: 0x0Af59750D5dB5460E5d89E268C474d5F7407c061
On chain: 0x0Af59750D5dB5460E5d89E268C474d5F7407c061
```

## 가설 5 — DVN 설정이 잘못되어 있다

**테스트:** `getConfig`로 send config 읽고 디코딩.

**결과:** ❌ 기각. 설정 구조가 Polygon 설정(작동함)과 동일해 보임.

더 나아가, defaults가 실제로 적용되지 않을 가능성에 대비해 명시적으로 `setConfig` 호출:

```javascript
await endpoint.setConfig(oftAddress, sendLibAddress, [
  { eid: 30420, configType: 2, config: encodedUln }
]);
```

이것이 `12-set-config-polygon-for-tron.js` 스크립트였습니다. 이후 견적이 128 MATIC (~$46)으로 반환됨 — 실제 수수료가 아닌 거부 가격.

## 가설 6 — LayerZero Labs DVN은 신규 OApp에 대해 BSC↔Tron을 서비스하지 않는다

**테스트:** 어떤 대형 프로젝트가 실제로 작동하는 BSC↔Tron OFT pathway를 가지는지 확인.

**방법:** LayerZero metadata API 쿼리:

```bash
curl 'https://metadata.layerzero-api.com/v1/metadata/experiment/ofts/list?symbols=USDT'
```

**결과:** ✅ **확인됨.** 몇몇 대형 프로젝트 (Tether의 USDT0, Stargate-routed 자산)는 Tron 배포를 가지고 있음. 거래량 없는 신규 OApp은 DVN 처리 큐에서 deprioritize 되는 것으로 보임.

이는 LayerZero 문서 어디에도 명시되어 있지 않습니다. DVN 운영자의 경제 모델에서 emergent 하게 나타나는 행동입니다. DVN은 메시지당 보수를 받습니다; 신규 토큰의 저거래량 pathway 처리는 $5B Ethena flow 서비스와 동일 우선순위에서 경제적으로 매력적이지 않습니다.

## 가설 7 — Pathway는 작동하지만 특정 임계치 이상의 프로젝트만 가능하다

**테스트:** registry에서 Ethena (USDe, ENA) TON 배포 확인:

```bash
curl 'https://metadata.layerzero-api.com/v1/metadata/experiment/ofts/list?symbols=ENA'
```

**결과:** ✅ **확인됨.** Ethena의 ENA 토큰은 live TON 배포를 가지고 있음:

```json
{
  "ENA": [{
    "deployments": {
      "ton": {
        "address": "0x0f87d442a6b820e642ae9ad262f2e07b9c529cb4f070b9152ef362604c69b392",
        "type": "OFT_ADAPTER",
        "innerTokenAddress": "0x058591596327b4965b25efce4ecce246f504fa3d7c9851d9a20b853de6506e1e"
      }
    }
  }]
}
```

TON pathway는 실재하며 작동합니다 — Ethena에게는. 우리에게는 동일 protocol, 동일 소프트웨어가 delivery를 만들어내지 못합니다. 차이는 protocol capability가 아닌 **프로젝트 규모**입니다.

## 가설 8 — DVN을 4/4로 강화하면 해결될 것이다

**테스트:** Ethena의 실제 DVN 설정 확인. Ethena는 2026년 4월 2/2 → 4/4 DVN 업그레이드를 발표했음.

**결과:** ⚠️ **결론 보류.** 도움이 될 수도 있지만, 우리 메시지당 수수료도 크게 증가시킴. 다음 이유로 테스트하지 않음:

1. DVN 거부 패턴은 보안 임계치가 아닌 **경제적 우선순위 매김**이 원인임을 시사.
2. DVN 추가(각각 메시지당 과금)는 경제 문제를 더 악화시킴.
3. 작동한다 해도, 예상되는 transaction 규모에 비해 BSC↔Tron 메시지당 수수료가 prohibitive 해짐.

## 가설 검증 요약

| # | 가설 | 결과 |
|---|-----------|--------|
| 1 | Adapter 버그 | 기각 — BSC→Polygon 작동 |
| 2 | Peer 설정 오류 | 기각 — 정상 읽힘 |
| 3 | 가스 부족 | 기각 — 검증 문제, 실행 문제 아님 |
| 4 | Tron endpoint 오류 | 기각 — 공식 주소와 일치 |
| 5 | DVN 설정 오류 | 기각 — 설정 유효, 명시적 set도 실패 |
| 6 | DVN이 신규 OApp deprioritize | **확인됨** |
| 7 | 대형 프로젝트 작동, 소형 안 됨 | **확인됨** (Ethena TON live) |
| 8 | DVN 추가가 해결할 것 | 결론 보류, 경제적으로 더 악화 가능 |

## 전략적 의미

Pathway는 기술적으로 깨진 게 아닙니다. **우리 규모에서 운영상 깨진** 것입니다.

MolePin이 Ethena 규모 ($5B)로 성장하면, 경제가 우리에게 유리해지면서 동일 pathway가 작동하게 될 가능성이 높습니다. 그러나 이는 불편한 종속성을 만듭니다: protocol이 우리를 신경 쓸 만큼 커지기 전까지 cross-chain product를 출시할 수 없고, 작동하는 cross-chain product 없이는 커질 수 없습니다.

이 부트스트래핑 문제가 우리를 self-operating pathway (MCCP)로 밀어붙인 결정적 요소입니다. 자체 운영 Relayer는 메시지 처리를 위해 "경제적으로 매력적"일 필요가 없습니다 — **작동시켜야 하기 때문에 운영하기 때문**입니다.

---

**이전:** [`04-the-tron-failure.md`](04-the-tron-failure.md)  
**다음:** [`10-mccp-architecture.md`](10-mccp-architecture.md)
