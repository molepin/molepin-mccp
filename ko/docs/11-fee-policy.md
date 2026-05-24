# 11 — 수수료 정책

모든 전송 규모에서 MCCP가 경쟁할 수 있게 하는 가변 수수료 모델.

## 좋은 수수료의 형태

세 가지 제약을 균형 잡아야 합니다:

1. **실제 비용 커버.** 목적지 chain의 gas, relayer 컴퓨팅, 멀티시그 서명, 모니터링. 메시지당 거의 고정적, 이동된 가치와 무관.
2. **모든 전송 규모에 공정.** $10 전송 사용자가 30%를 내면 안 됨. $1M 전송 사용자가 0.2%를 내면 안 됨.
3. **예측 가능.** 사용자가 정책을 보고 비용을 surprise 없이 계산할 수 있어야 함.

## MCCP 공식

```
fee = max(
    baseFee[dstChain],          # 목적지 chain 비용 floor
    amountUSD × rate(amountUSD), # 계층화된 percentage
    capFee                      # 절대 ceiling
)
```

세 컴포넌트, 각각 특정 역할:

- `baseFee`는 목적지 chain의 relayer 실제 gas 비용을 커버. chain마다 gas 경제가 다르므로 목적지별로 다름.
- Percentage 컴포넌트는 **계층화** — 전송 규모가 커질수록 rate 감소, 우리 비용이 거의 고정임을 반영.
- `capFee`는 최대 수수료에 hard ceiling. cap 없으면 큰 전송이 과하게 지불 (우리 비용은 고정이므로).

## 계층화된 rate

```
amount             |  rate
-------------------|--------
$0 – $100          |  50 bps (0.50%)
$100 – $1,000      |  30 bps (0.30%)
$1,000 – $10,000   |  15 bps (0.15%)
$10,000 – $100,000 |   5 bps (0.05%)
$100,000+          |  $50 flat (rate 미적용)
```

## 구체적 결과

$0.30 base, 위 계층 rate, $50 cap 조합:

| 전송 | base | tier × rate | applied | 실효 % |
|----------|------|-------------|---------|------------|
| $10 | $0.30 | $0.05 | $0.30 | 3.00% |
| $50 | $0.30 | $0.25 | $0.30 | 0.60% |
| $100 | $0.30 | $0.50 | $0.50 | 0.50% |
| $500 | $0.30 | $1.50 | $1.50 | 0.30% |
| $1,000 | $0.30 | $1.50 | $1.50 | 0.15% |
| $5,000 | $0.30 | $7.50 | $7.50 | 0.15% |
| $10,000 | $0.30 | $5.00 | $5.00 | 0.05% |
| $50,000 | $0.30 | $25.00 | $25.00 | 0.05% |
| $100,000 | $0.30 | $50.00 | $50.00 | 0.05% |
| $500,000 | $0.30 | $50.00 (cap) | $50.00 | 0.01% |
| $1,000,000 | $0.30 | $50.00 (cap) | $50.00 | 0.005% |

곡선은 부드럽고, 최댓값은 bounded, protocol은 작은 전송에서 비용을 커버.

## 각 segment에서 경쟁사 대비

| 전송 | MCCP | LayerZero | Defiway | Stargate |
|----------|------|-----------|---------|----------|
| $10 | $0.30 | $0.42 | $0.02 | $0.004 |
| $100 | $0.50 | $0.42 | $0.20 | $0.04 |
| $1,000 | $1.50 | $0.42 | $2.00 | $0.40 |
| $10,000 | $5.00 | $0.42 | $20.00 | $4.00 |
| $100,000 | $50.00 | $0.42 | $200.00 | $40.00 |

MCCP는 큰 전송에서 LayerZero에 패배 (LayerZero는 진정한 고정 수수료 모델). 그러나 Defiway는 전 범위에서 압도, Stargate와 같은 범위.

MCCP가 큰 전송에서 이기지 못하는 대가는 **운영 신뢰성** — 메시지가 5시간 INFLIGHT로 정체되는 대신 우리는 실제로 처리합니다.

$50–$5,000 범위로 예상되는 실제 사용자에게, MCCP는 셋 모두와 경쟁력 있음.

## 체인별 base fee 조정

체인마다 gas 경제가 매우 다름. base fee가 이를 반영해야:

```
목적지         | 일반 mint/unlock gas       | baseFee (USD)
----------------|----------------------------|---------------
BSC             |  ~50k gas at 3 gwei BNB    |  $0.15
Polygon         |  ~50k gas at 30 gwei MATIC |  $0.05
Tron            |  ~10 TRX energy            |  $0.30
Solana          |  ~5,000 lamports           |  $0.01
TON             |  ~0.02 TON                 |  $0.10
```

구현 노트: base fee는 governance가 설정 가능, 실제 relayer 비용 데이터 기반 주기적 재조정.

## Promotional 레버

MCCP가 Phase 1에서 owner-controlled이므로, protocol bridge가 갖지 못한 promotional 도구가 있습니다:

- **첫 N개 전송 무료.** 신규 사용자는 첫 3건 cross-chain 전송 무료.
- **Holder 할인.** X MOL 이상 보유자는 cross-chain 수수료 25% off.
- **Volume tier.** 최근 30일 $100k 이상 이동한 wallet은 한 tier 아래로 조정.
- **시간 한정 프로모션.** "Tron Week" — 7일간 모든 Tron-bound 전송 50% off.

이것들은 protocol 기능이 아닌 **비즈니스 레버**. 컨트랙트 업그레이드로 A/B 테스트, volume 개선 관찰, iterate.

## 수수료 oracle 문제

Percentage 계산은 USD로, 컨트랙트는 토큰을 보유. 각 chain에서 MOL/USD price oracle이 필요.

옵션:

1. **기존 oracle 사용** (MOL이 listed 되면 Chainlink Price Feed; 아니면 DEX TWAP).
2. **Off-chain price 제출 + on-chain attestation.** Relayer가 멀티시그 서명과 함께 MOL/USD를 주기적으로 제출. 저렴, oracle submitter (우리) 신뢰 필요.
3. **수수료 자체를 토큰화.** 어떤 토큰을 bridge 하든 stablecoin (USDT/USDC)으로 수수료 부과. 최고 UX, 사용자가 stablecoin 보유 필요.

Phase 1은 옵션 2를 1시간 업데이트 주기로. Phase 2는 Chainlink 등재 후 옵션 1로 마이그레이션.

## 수수료 수금 및 배분

MCCP에서 수금된 수수료는 chain별 treasury 컨트랙트에 누적. 초기 배분 계획:

```
60%  운영 (relayer 운영비, gas 준비금)
20%  보안 준비금 (stuck 메시지 보험 자금)
20%  토큰 treasury (MOL 보유자 프로그램, 생태계 grant)
```

이는 protocol 정책이 아닌 operator 정책. governance가 업데이트 가능.

## 이 수수료 모델이 옳은 이유

protocol의 실제 비용 구조 (메시지당 거의 고정, 작은 가변 risk 컴포넌트) 반영. 투명. 유연. LayerZero가 과다 청구하는 segment (작은 전송)와 Defiway가 과다 청구하는 segment (큰 전송) 양쪽에서 경쟁 가능. 그리고 어떤 protocol-level bridge도 제공할 수 없는 pricing 레버 — 프로모션, 할인, 시간 한정.

운영 응답성이 전략적 moat인 자체 운영 protocol을 위한 수수료 일정은 LayerZero가 변경할 수 없는 것을 **우리는 변경할 수 있는 것**으로 만들어 그 moat를 강화해야 합니다.

---

**이전:** [`10-mccp-architecture.md`](10-mccp-architecture.md)  
**다음:** [`14-roadmap.md`](14-roadmap.md)
