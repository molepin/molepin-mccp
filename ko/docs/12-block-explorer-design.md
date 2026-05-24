# 12. MCCPScan — 블록 익스플로러 디자인

`scan.molepin.com`은 MCCP의 공개 검증 인터페이스다. 모든 트랜스퍼의 종단 간 라이프사이클 — 소스 락 이벤트, 수수료, 릴레이어 서명 존재, 목적지 전달 — 을 단일 뷰에서 보여줘야 한다.

## 왜 자체 익스플로러가 필요한가

기존 블록 익스플로러는 이를 할 수 없다. BscScan은 BSC만 보고, Tronscan은 Tron만 본다. 누구도 트랜스퍼 중심으로 다중 체인 데이터를 인덱싱하지 않는다.

LayerZeroScan은 LayerZero 메시지를 위한 이 종류의 일을 하지만, 우리는 LayerZero를 사용하지 않는다 (적어도 Phase 1에서는). 우리는 MCCP를 사용한다.

따라서 우리가 만든다.

## 페이지

- `/` — 최근 트랜스퍼, 5초마다 자동 새로 고침
- `/tx/[id]` — 단일 트랜스퍼 상세 (상태, 소스 링크, 목적지 링크, 원시 다이제스트, 서명)
- `/address/[addr]` — 주소가 발송하거나 받은 트랜스퍼
- `/chain/[id]` — 체인별 통계, 처리량, 마지막으로 본 블록
- `/api/transfers` — JSON 목록, 커서 페이지네이션
- `/api/transfer/[id]` — JSON 상세
- `/api/stats` — 24시간/7일/30일 집계 통계

## 기술 스택

- **Next.js 14** (App Router) — 서버 컴포넌트 + 클라이언트 컴포넌트 혼합
- **Postgres** (릴레이어 DB의 읽기 전용 복제본) — 새 인프라 없음
- **SWR** — 클라이언트측 데이터 페칭 및 캐싱
- **Tailwind CSS** — 빠른 UI 작성
- 선택적으로 **Redis** — 무거운 집계용

## 데이터 모델

`transfers` 테이블이 핵심이다:

| 컬럼 | 타입 | 설명 |
|------|------|------|
| src_chain_id, src_nonce | (uint, uint) | 기본 키. 리플레이 방지 키. |
| src_tx, src_block | (hash, uint) | 소스 체인 영수증 |
| dst_chain_id, dst_tx | (uint, hash) | 목적지 영수증 (전달 시 채워짐) |
| sender, recipient | (addr, addr) | EOA |
| amount, fee_amount | (string, string) | BigInt 정밀도 손실 방지를 위해 문자열 |
| digest | bytes32 | 서명된 값 |
| status | enum | pending / delivered / failed |
| delivered_at, created_at | (ts, ts) | 라이프사이클 타임스탬프 |

## 분리 원칙

릴레이어 DB와 익스플로러 DB는 **다른 데이터베이스 사용자**다:

- 릴레이어 사용자: 모든 권한 (INSERT, UPDATE, DELETE, SELECT)
- 익스플로러 사용자: SELECT만

이것은 익스플로러 버그가 릴레이어 운영에 영향을 미치지 않도록 보장한다. 익스플로러는 데이터를 읽기만 한다 — 절대 쓰지 않는다.

## 보안 고려사항

- **속도 제한**: 익스플로러 API는 모든 외부에 노출되므로 IP별 + Origin별 속도 제한
- **인증 없음**: 익스플로러는 공개; 우리 자체 분석 대시보드가 별도로 (인증된) 존재
- **검색 인덱스**: 어드레스와 트랜잭션 해시로 모두 인덱싱
- **TLS 종료**: CloudFlare를 통해; 직접 출처 노출 없음

## 모니터링

익스플로러는 우리 시스템의 다른 부분과 마찬가지로 모니터링된다:

- API 응답 시간 (목표: p95 < 300ms)
- DB 쿼리 시간
- 클라이언트 오류 (Sentry)
- 캐시 적중률 (Redis가 있는 경우)

## 다음

- [10. MCCP 아키텍처](./10-mccp-architecture.md) — 시스템의 다른 부분
- [13. 보안 모델](./13-security-model.md) — Phase별 보안 약속
