# 14 — 로드맵

현재 상태에서 production-grade 멀티체인 MCCP까지의 구축 계획.

## 현재 위치 (2026년 5월)

- LayerZero V2 OFT 컨트랙트를 BSC, Polygon, Tron 메인넷에 배포 완료 (모두 검증됨).
- BSC ↔ Polygon pathway LayerZero를 통해 작동 확인.
- BSC ↔ Tron pathway LayerZero를 통해 비작동 확인.
- 결정 확정: MCCP 구축, Tron pathway를 proving ground로 시작.

## Phase 1 — Tron PoC (1–6주차)

목표: 깨진 LayerZero BSC↔Tron pathway를 작동하는 MCCP 운영 버전으로 대체.

### 1주차 — 컨트랙트 설계

- MCCP v0.1 스펙 작성.
- BSC용 Adapter v2: LayerZero OFTAdapter와 동일한 lock-token 로직, 그러나 LayerZero의 send/deliver 대신 MCCP send/deliver. emergency-recover 상속하여 현재 LZ Adapter에 잠긴 101 MP 이동 가능.
- Tron용 OFT v2: MCCP 메시지 처리 포함 native mint/burn.
- BSC 테스트넷과 Tron Shasta(테스트넷)에 배포.

### 2주차 — Relayer v0.1

- BSC와 Tron용 Node.js indexer + sender.
- 단일 키 서명 (Phase 1은 단순하게 시작).
- 인메모리 큐 + 상태용 SQLite.
- 테스트넷 컨트랙트 대상 실행. BSC→Tron, Tron→BSC 왕복 확인.

### 3주차 — Explorer v0.1

- Next.js + shadcn/ui.
- messageId, address, tx hash로 검색.
- 상태 표시, WebSocket 실시간 업데이트.
- 테스트넷 relayer와 로컬 실행.

### 4주차 — 메인넷 배포

- MCCP 컨트랙트를 BSC와 Tron 메인넷에 배포.
- 메인넷 전 컨트랙트 감사 (작은 범위 = 더 빠르고 저렴한 감사).
- LayerZero Adapter에 잠긴 101 MP를 emergency-recover로 새 Adapter로 이동.

### 5주차 — Production 강화

- HSM 기반 서명 (AWS KMS).
- Production Postgres, 캐시용 Redis.
- 탐색기 앞에 Cloudflare.
- 모니터링 (Prometheus + Grafana), 알림 (PagerDuty).

### 6주차 — Soft launch

- 내부 팀과 선택된 베타 사용자만.
- 목표: 50건 왕복 전송 무사고.
- 이상한 점 기록. Iterate.

### Phase 1 성공 기준

- 100건 BSC↔Tron 왕복 전송, operator 개입 없이.
- 평균 전달 시간 < 3분.
- 24시간 이상 stuck 메시지 0건.
- 7일 연속 탐색기 100% uptime.

## Phase 2 — Polygon + EVM 확장 (7–10주차)

목표: MCCP가 EVM landscape를 커버하게 하여 LayerZero EVM 배포를 대체.

### 7주차 — Polygon

- Polygon 메인넷에 MCCP OFT 배포.
- Polygon을 relayer에 추가 (이미 EVM-형태, 거의 복붙).
- MCCP 형태로 peer 관계 설정 (LayerZero 미관여).

### 8주차 — 멀티시그 마이그레이션

- Phase 2 멀티시그 signer 추가.
- 모든 MCCP 컨트랙트의 소유권을 2-of-3 멀티시그로 이전.
- 모든 signer와 함께 멀티시그 flow 테스트.

### 9주차 — 더 많은 EVM chain

- 비즈니스 필요시 Arbitrum, Base, Optimism 추가.
- 각 chain은 EVM 추가의 경우 약 1주 작업 (배포 + 검증 + relayer adapter + explorer chain config).

### 10주차 — 전체 LayerZero 마이그레이션

- MCCP가 이제 cross-chain의 primary임을 사용자에게 알림.
- LayerZero 컨트랙트는 진행 중 메시지를 위한 fallback으로 유지.
- molepin.com을 MCCP 참조로 업데이트.

## Phase 3 — Solana + TON (11–22주차)

목표: MolePin이 실제로 필요로 하는 non-EVM chain 커버.

### 11–16주차 — Solana

Solana 추가는 EVM 추가보다 훨씬 오래 걸림 — Rust 컨트랙트 (Anchor framework)와 Solana 특화 도구 필요.

- 11주차: MCCP-Solana 컨트랙트 스펙.
- 12-13주차: Anchor 프로그램 작성.
- 14주차: Devnet 테스트, 감사 준비.
- 15주차: 감사 + 메인넷 배포.
- 16주차: 내부 사용자와 soft launch.

### 17–22주차 — TON

TON은 더 가파른 학습 곡선 추가 (FunC/Tact 언어, Actor 모델).

- 17주차: in-house 전문성 없으면 TON 개발자 고용 또는 훈련.
- 18-20주차: TON용 FunC 컨트랙트 MCCP OFT.
- 21주차: 감사 + 메인넷.
- 22주차: 출시.

### Phase 3 성공 기준

- MolePin 사용자가 BSC, Polygon, Tron, Solana, TON 사이에서 MOL을 자유롭게 전송.
- 어떤 pathway든 p50 지연 < 3분.
- 월별 총 stuck 메시지 < 1%.

## Phase 4 — 점진적 분산화 + protocol 개방 (3분기+)

목표: operator 집중도 감소, 3rd party 토큰 발행자에게 MCCP 개방 평가.

### Validator 네트워크

- 멀티시그를 3 → 5 → 7 signer로 확장.
- 외부 validator 모집 (감사 firm, 기존 crypto operator).
- 수동 멀티시그에서 LayerZero 스타일 DVN 모델로 마이그레이션 — 다수 독립 attester와 설정 가능한 임계치.

### Protocol 개방

- MCCP 토큰 통합을 다른 프로젝트에 개방할지 결정.
  - **장점:** 다른 토큰 수수료 수익. 네트워크 효과.
  - **단점:** 운영 부담 빠르게 증가. 보안 표면 확대.
- 개방한다면 MCCP SDK와 통합 가이드 출판.
- 일반 공개 전 3-5개 초대 프로젝트와 소규모 비공개 베타.

### MCCP 거버넌스

- 수수료 정책 변경, chain 추가, 보안 업데이트를 위한 가벼운 거버넌스 고려.
- MOL 토큰 utility 확대: MOL 보유자가 protocol parameter 투표.
- (별도 MCCP 토큰 미생성 — 복잡도 증가, MOL 희석)

## 자원 추정

| Phase | 기간 | 인력 | 외부 비용 |
|-------|----------|--------|---------------|
| Phase 1 | 6주 | 풀타임 founder 1 + 파트타임 백엔드 1 | ~$15k (감사 + 인프라) |
| Phase 2 | 4주 | 동일 팀 | ~$5k (인프라 확장) |
| Phase 3 | 12주 | Phase 1 팀 + Solana dev + TON dev | ~$50k (감사 2회 + 개발 계약) |
| Phase 4 | 6개월+ | Phase 1 팀 + 외부 validator | 가변 |

점진적 분산화를 갖춘 완전 멀티체인 MCCP까지: **약 6개월의 집중 작업, 약 $70k 외부 비용**.

## 일정이 지연되면 무엇이 잘림

우선순위 순 (밑에서부터 자름):

1. Phase 4 protocol 개방 (완전히 미룰 수 있음).
2. Phase 3 TON 지원 (TON이 urgent 아니면 2026 4분기로 연기).
3. Phase 2 Polygon 외 추가 EVM chain (한 번에 한 chain).
4. Phase 2 멀티시그 마이그레이션 (강화된 HSM으로 단일 키 운영 연장).

**잘리지 않는** 것:

1. Phase 1 BSC↔Tron 작동.
2. 감사.
3. 블록 탐색기.
4. 잠긴 101 MP 회수.

## 리스크와 대응

| 리스크 | 가능성 | 대응 |
|------|-----------|----------|
| Solana 개발자 부재 | 중 | 계약직 고용; 비싸지만 블로킹 아님. |
| TON 개발자 부재 | 고 | Phase 3 TON 연기; Solana 먼저 출시. |
| 감사가 critical 이슈 발견 | 중 | 표준. 수정, 재감사, 일정 2-4주 push. |
| MolePin volume이 Phase 3 정당화 못함 | 가능 | Phase 1+2만 운영; volume이 보장될 때 Phase 3 재검토. |
| LayerZero가 Tron pathway 해제 | 중 | MCCP 계속 구축. 이 trail의 교훈은 protocol 의존성이 전략적 리스크임. |

## 12개월 후 성공의 모습

- MCCP가 BSC ↔ Polygon ↔ Tron ↔ Solana ↔ TON를 단일 팀 운영하되 멀티시그 서명으로 운영.
- scan.molepin.com이 MOL cross-chain 활동 추적의 canonical 장소.
- 50,000+ cross-chain 전송 누적 처리.
- 자금 손실 사고 0건.
- 수금된 총 수수료가 운영 손익분기 도달.
- MolePin 팀이 MCCP를 3rd party에 개방할 옵션 (의무 아님) 보유.

---

**이전:** [`11-fee-policy.md`](11-fee-policy.md)
