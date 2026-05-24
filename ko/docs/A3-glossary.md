# A2. 용어집

## 일반 LayerZero / 크로스체인 용어

- **DVN (Decentralized Verifier Network)** — 크로스체인 메시지를 검증하는 LayerZero V2 컴포넌트
- **Executor** — 목적지 체인에서 `lzReceive`를 제출하는 LayerZero V2 컴포넌트
- **EID (Endpoint ID)** — LayerZero V2 체인 식별자 (예: 30102 = BSC, 30420 = Tron)
- **OApp (Omnichain Application)** — 일반 LayerZero V2 애플리케이션 컨트랙트
- **OFT (Omnichain Fungible Token)** — LayerZero V2의 ERC-20 등가 크로스체인 토큰 표준
- **OFTAdapter** — 토큰이 이미 존재하는 체인용 OFT 패턴; 락 앤 민트

## MCCP 용어

- **MCCPAdapter** — 홈 체인에서 MOL을 락/언락하는 컨트랙트 (Phase 1에서 BSC)
- **MCCPToken** — 홈 체인 락과 1:1로 민트/번하는 원격 체인 ERC-20
- **MCCPRelayer** — MCCP 메시지를 관찰하고 제출하는 오프체인 Node.js 서비스
- **MCCPScan** — `scan.molepin.com`의 공개 블록 익스플로러
- **digest** — 검증을 위해 릴레이어가 서명하는 keccak256 값
- **processed map** — 동일 체인 리플레이를 방지하는 `processed[srcChain][srcNonce] → bool` 매핑
- **inflight** — LayerZero 용어, 전송 후 DVN이 아직 커밋하지 않은 트랜잭션
- **finalized** — 체인이 트랜잭션이 영구적이라고 간주하는 상태 (체인별로 정의됨)

## MolePin 비즈니스 용어

- **MOL** — MolePin 토큰 심볼; BEP-20 (BSC), 곧 더 많은 체인에서 네이티브
- **BUCKS** — MolePin의 결제 서비스
- **국민월랫** — MolePin의 모바일 지갑 제품
- **DEXignation** — MolePin의 크로스체인 DEX

## 보안 용어

- **HSM (Hardware Security Module)** — 키가 절대 평문으로 추출되지 않도록 보장하는 키 보호 인프라
- **다중서명 (Multisig)** — N명의 서명자 중 M명이 트랜잭션을 인증해야 함; Gnosis Safe가 일반적 구현
- **임계값 서명 (Threshold Signature)** — N명의 검증자 중 임계값이 단일 서명을 협력적으로 생성; FROST, GG18 등
- **리오그 (Reorg)** — 체인이 이전에 게시된 블록을 폐기하고 다른 블록 시퀀스로 대체하는 것
- **확인 깊이 (Confirmation Depth)** — 트랜잭션을 처리하기 전 기다리는 블록 수; 리오그 방어

## 운영 용어

- **정산 (Reconciliation)** — 다른 위치에서 두 값이 같아야 한다는 것을 정기적으로 확인하는 것; MCCP의 경우 BSC 락 = 합 원격 totalSupply
- **온콜 (On-call)** — 인시던트가 발생하면 즉시 대응 가능한 운영자
- **인시던트 (Incident)** — 시스템 동작이 예상과 다른 사건; 대응이 필요할 수 있음
- **SLA (Service Level Agreement)** — 사용자에 대한 신뢰성 약속 (예: 1분 이내 전달)
