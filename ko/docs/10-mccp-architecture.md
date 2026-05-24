# 10 — MCCP 아키텍처

MolePin Cross-Chain Protocol. MolePin이 실제로 필요한 chain 커버리지를 갖춘, 소규모 자체 운영 LayerZero 영감 기반 protocol.

## 설계 원칙

> **MCCP는 LayerZero가 우리 토큰만을 위해, 우리 운영 우선순위로, 우리 일정에 맞춰 만들어졌다면 어떤 모습이었을지에 대한 답입니다.**

이게 전체 frame입니다. 검증된 design pattern들을 차용 (Endpoint / Adapter / messaging primitive / 블록 탐색기). 단일 프로젝트 컨텍스트에 맞지 않는 부분들은 제거 (탈중앙 DVN 마켓플레이스, 토큰화된 validator 경제, 100-chain 야망). 소형 프로젝트 경제가 작동하게 만드는 부분들은 추가 (가변 수수료 정책, owner 통제형 chain 확장, 단일 팀 운영 책임).

## IC (Interchange) 메타포

MCCP를 사고하기에 유용한 방식이자 강한 마케팅 frame:

> "각 블록체인은 고속도로다. MCCP는 그 사이의 인터체인지(IC)다. 트래픽이 IC를 통해 고속도로 사이를 자유롭게 흐르고, on-ramp와 off-ramp가 예측 가능하다."

```
   고속도로 1 (BSC)      고속도로 2 (Polygon)
        │                       │
        │                       │
        └───────IC ─────────────┘
              ╱│╲
             ╱ │ ╲
            ╱  │  ╲
   지방도   │   해안도로
   (Tron)   │     (TON)
                │
            고속도로 3
           (Solana, 미래)
```

사용자는 어떤 protocol이 인터체인지를 구현하는지 생각하지 않습니다. 그저 본다: "BSC에 MOL이 있고, Tron에 MOL이 필요해. IC를 통과한다."

## 핵심 컴포넌트

```
┌─────────────────────────────────────────────────────────────┐
│                      사용자 / dApp                            │
└─────────────────────────────────────────────────────────────┘
            │              │              │
   BSC      │   Polygon    │    Tron      │   (미래: SOL, TON)
            ↓              ↓              ↓
┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│ MCCP Adapter │  │ MCCP Token   │  │ MCCP Token   │
│ (lock/unlock)│  │ (mint/burn)  │  │ (mint/burn)  │
│              │  │              │  │              │
│ Inner: MOL   │  │ Mints MOL    │  │ Mints MOL    │
└──────┬───────┘  └──────┬───────┘  └──────┬───────┘
       │ events           │ events           │ events
       ↓                  ↓                  ↓
┌─────────────────────────────────────────────────────────────┐
│                     MCCP Relayer                             │
│                                                              │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐                     │
│  │BSC Listen│ │Pol Listen│ │Tron Listn│  ←   체인별         │
│  └────┬─────┘ └────┬─────┘ └────┬─────┘      indexer        │
│       │            │            │                            │
│       └────────────┴────────────┘                           │
│                    ↓                                         │
│              ┌──────────┐                                    │
│              │  Queue   │   (Redis / RabbitMQ)              │
│              └────┬─────┘                                    │
│                   ↓                                          │
│              ┌──────────┐                                    │
│              │ Validator│   (멀티시그, 확인 규칙)            │
│              └────┬─────┘                                    │
│                   ↓                                          │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐                     │
│  │BSC Send  │ │Pol Send  │ │Tron Send │  ← 체인별 sender    │
│  └──────────┘ └──────────┘ └──────────┘                     │
│                                                              │
│  + Postgres (메시지 상태)                                    │
│  + Prometheus + Grafana (메트릭, 알림)                       │
└─────────────────────────────────────────────────────────────┘
                            │
                            ↓ writes
┌─────────────────────────────────────────────────────────────┐
│                MCCP Scan (scan.molepin.com)                  │
│                                                              │
│  공개 웹 UI:                                                 │
│    - 모든 cross-chain 메시지                                 │
│    - messageId / sender / recipient로 검색                   │
│    - 상태: PENDING, VERIFIED, DELIVERED, FAILED              │
│    - 체인별 tx 해시 링크                                     │
│    - WebSocket을 통한 실시간 업데이트                        │
│    - 수수료 정책 공개                                        │
│                                                              │
│  공개 API:                                                   │
│    - GET /api/message/:id                                    │
│    - GET /api/messages/recent                                │
│    - GET /api/stats/{daily,weekly,total}                     │
│    - WS /ws/messages (라이브 피드 구독)                      │
└─────────────────────────────────────────────────────────────┘
```

## 메시지 라이프사이클

MCCP의 모든 cross-chain 전송은 다음 라이프사이클을 따릅니다:

```
1. 사용자가 source-chain MCCP 컨트랙트의 send() 호출.
   → 컨트랙트가 토큰 잠금 (Adapter) 또는 소각 (OFT).
   → 컨트랙트가 messageId와 함께 MCCPMessageSent 이벤트 발생.
   → 상태: PENDING

2. Relayer indexer가 이벤트 포착.
   → 메시지를 큐에 푸시.
   → Postgres에 지속.

3. Relayer가 N개의 source-chain 컨펌 대기.
   → BSC: 12 blocks (~36초)
   → Polygon: 32 blocks (~64초)
   → Tron: 19 blocks (~57초)
   → 컨펌 임계치 통과 후 상태: VERIFIED.

4. 멀티시그 검증 (Phase 2+).
   → 다른 relayer signer들이 메시지에 서명.
   → 임계치 충족: 진행.
   → 상태: ATTESTED

5. 목적지 chain sender가 deliver() 실행.
   → 컨트랙트가 토큰 mint (OFT) 또는 unlock (Adapter).
   → 컨트랙트가 MCCPMessageDelivered 이벤트 발생.
   → 상태: DELIVERED

6. Scan이 deliver 이벤트 포착하여 UI 실시간 업데이트.
```

전체 일반 지연: chain pair에 따라 **1–3분**.

## 메시지 구조

```solidity
struct MCCPMessage {
    bytes32 messageId;     // canonical 필드들의 keccak256
    uint32  srcChainId;    // MCCP chain ID (native 아님)
    uint32  dstChainId;    // MCCP chain ID
    address sender;        // EVM 주소, non-EVM의 경우 padding
    bytes32 recipient;     // non-EVM 주소 지원을 위한 bytes32
    uint256 amount;        // shared decimals (기본 6)
    uint64  nonce;         // source chain별 순차 번호
    uint64  timestamp;     // source chain 블록 timestamp
    bytes   payload;       // 선택적 caller 정의 데이터
}
```

`bytes32 recipient`이 핵심 설계 결정 — EVM (20 bytes), Tron (21 bytes), Solana (32 bytes), TON 주소 (32 bytes via hash)를 모두 수용해야 함. Padding 규칙은 MCCP 스펙에 문서화됨.

## MCCP chain ID

native chain ID 및 LayerZero EID와 독립적 — 결합을 피하기 위해:

```
1   BSC
2   Polygon
3   Tron
4   Solana    (미래)
5   TON       (미래)
6   Ethereum  (미래)
7   Arbitrum  (미래)
8   Base      (미래)
9   Optimism  (미래)
10  Avalanche (미래)
```

Chain ID 할당은 owner-controlled. 신규 chain은 governance 검토(Phase 4)를 거치지만 Phase 1에서는 admin이 추가.

## Source-chain 인터페이스

```solidity
interface IMCCPSender {
    event MCCPMessageSent(
        bytes32 indexed messageId,
        uint32  indexed srcChainId,
        uint32  indexed dstChainId,
        address sender,
        bytes32 recipient,
        uint256 amount,
        uint64  nonce,
        uint256 fee
    );

    /// @notice Source chain에서 토큰 잠그고 cross-chain 메시지 발생.
    function send(
        uint32  dstChainId,
        bytes32 recipient,
        uint256 amount,
        bytes calldata payload
    ) external payable returns (bytes32 messageId);

    /// @notice 주어진 amount 전송의 native-token 수수료 견적.
    function quote(uint32 dstChainId, uint256 amount)
        external view returns (uint256 nativeFee);
}
```

## Destination-chain 인터페이스

```solidity
interface IMCCPReceiver {
    event MCCPMessageDelivered(
        bytes32 indexed messageId,
        uint32  indexed srcChainId,
        address recipient,
        uint256 amount
    );

    /// @notice Relayer set이 attest한 메시지 전달.
    ///         Phase 1: 인가된 relayer(들)만 호출 가능
    ///         Phase 2+: 멀티시그 attestation 필요
    function deliver(MCCPMessage calldata message) external;
}
```

## LayerZero 스타일 DVN은?

Phase 1에서 MCCP는 단일 relayer (우리)를 가집니다. 운영적으로 더 단순하며 수개월이 아닌 수 주 안에 출시 가능. 블록 탐색기가 DVN이 제공하는 투명성 계층을 대신 제공.

Phase 2에서 소규모 멀티시그 추가 — 2-of-3, relayer 역할은 우리 + 신중히 선택된 두 파트너.

Phase 3+에서 validator 확대, 결국 validator 역할을 개방하여 작은 규모에서 LayerZero DVN 패턴을 모방.

점진적 분산화는 명시적이며 [`13-security-model.md`](../../docs/13-security-model.md)에 로드맵화.

## 만들지 않을 것

집중을 유지하기 위해:

- **MCCP 토큰 없음.** Protocol 자체를 위한 governance/utility 토큰 생성하지 않음. MOL이 토큰; MCCP는 인프라. (Phase 4에서 community-validator 경제가 요구하면 재검토)
- **Phase 1에서 범용 메시지 전달 없음.** 토큰 전송만. 임의 메시지 전달은 명확한 use case 있으면 추후 가능.
- **실제로 사용하지 않는 chain은 지원 안 함.** 인상적으로 보이려고 100 chain을 나열하지 않을 것. MolePin이 필요로 할 때 chain 추가.

## LayerZero 대비 trade-off

| 측면 | LayerZero V2 | MCCP Phase 1 |
|--------|--------------|--------------|
| 지원 chain | 100+ | 출시 시 3개, 신중하게 확장 |
| Validator set | 설정 가능, multi-DVN | 단일 relayer (우리) |
| 토큰 통합 | Permissionless, OFT 표준 | 각 chain의 컨트랙트를 우리가 배포 |
| 수수료 모델 | 고정 messaging fee | 하이브리드 (base + percentage + cap) |
| 탐색기 | LayerZeroScan | scan.molepin.com (오픈) |
| 운영 우선순위 | DVN 경제에 의해 결정 | 우리에 의해 결정 |
| Stuck 메시지 해결 시간 | 티켓 열고 대기 | 우리 relayer 재시작 |
| 보안 모델 | DVN 합의 | 우리 relayer + 멀티시그 (Phase 2) |
| 분산화 | 높음 (이론상) | 초기 낮음, 시간에 따라 증가 |

운영 신뢰성과 우리 니즈에 맞는 chain 커버리지를 위해 명시적으로 분산화를 trade-off 합니다. 사용자에게 거래 조건을 공개적으로 제시.

---

**이전:** [`05-hypothesis-testing.md`](05-hypothesis-testing.md)  
**다음:** [`11-fee-policy.md`](11-fee-policy.md)
