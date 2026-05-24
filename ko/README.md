# MolePin Cross-Chain Protocol (MCCP)

**🌐 언어:** [English](../README.md) · **한국어**

> LayerZero V2 OFT 배포에서 시작해 자체 cross-chain protocol 설계까지 이르는 실제 엔지니어링 여정.
>
> 이 저장소는 그 과정에서 발견한 실패, 결정, 그리고 만들어낸 아키텍처를 있는 그대로 기록한 것입니다.

[![License: CC BY 4.0](https://img.shields.io/badge/License-CC%20BY%204.0-lightgrey.svg)](https://creativecommons.org/licenses/by/4.0/)
[![Code License: MIT](https://img.shields.io/badge/Code-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![Docs](https://img.shields.io/badge/docs-EN%20%2B%20KO-green.svg)](docs/)

---

## 이 저장소는 무엇인가

마케팅용 저장소가 **아닙니다.** 28시간 이상의 멀티체인 배포 작업을 — 실수, 놀라운 발견, 방향 전환 모두 포함해서 — 있었던 그대로 기록한 엔지니어링 일지입니다.

기록 범위:

1. **MolePin (MOL)** 토큰을 **LayerZero V2 OFT**를 사용해 BSC, Polygon, Tron 메인넷에 배포
2. 직접적인 실험을 통해 LayerZero의 **BSC ↔ Tron pathway가 신규 OApp에 대해 운영상 작동하지 않는다**는 사실을 발견 (문서상으로는 지원한다고 명시되어 있음에도)
3. 대안 protocol들을 체계적으로 비교: Wormhole NTT, Chainlink CCIP CCT, Stargate, Defiway
4. **자체 토큰 발행자가 Tron + Solana + TON을 동시에 지원받을 수 있는 단일 protocol이 존재하지 않음**을 검증
5. **MCCP (MolePin Cross-Chain Protocol)** 설계 — 가변 수수료 모델과 공개 블록 탐색기를 갖춘 LayerZero 영감 기반의 자체 운영 protocol

토큰 프로젝트를 위한 cross-chain 인프라를 검토 중이라면, 이 trail이 수 주일을 절약해줄 것입니다.

---

## 관련 저장소

이 저장소는 [**molepin-v2-verification**](https://github.com/molepin/molepin-v2-verification)의 **후속편**입니다 — BSC, Polygon, Tron 에 걸친 MolePin v2 omnichain LayerZero V2 OFT 배포의 on-chain 검증 trail.

거기서 진행한 배포가 바로 여기 [`docs/04-the-tron-failure.md`](docs/04-the-tron-failure.md)에 문서화된 Tron pathway 실패를 드러냈습니다. MCCP는 그 실패에 대한 아키텍처적 답입니다.

```
molepin-v2-verification    →    molepin-mccp (이 repo)
"무엇을 배포했는가"              "LayerZero가 우리를 서비스 못 할 때 무엇을 만들었는가"
```

배포 컨텍스트를 원하시면 v2-verification을 먼저 읽으세요. 그 작업에서 발전된 전략, 아키텍처, 자체 운영 프로토콜 설계를 원하시면 이 저장소를 읽으세요.

---

## 목차

### Part 1 — 배포 스토리

- [`docs/01-context-and-goal.md`](docs/01-context-and-goal.md) — 우리가 만들려고 한 것과 그 이유
- [`docs/02-deployment-walkthrough.md`](docs/02-deployment-walkthrough.md) — BSC, Polygon, Tron 배포 단계별 기록
- [`docs/03-peer-and-dvn-setup.md`](docs/03-peer-and-dvn-setup.md) — LayerZero V2 peer 매시와 DVN 설정

### Part 2 — 발견

- [`docs/04-the-tron-failure.md`](docs/04-the-tron-failure.md) — BSC↔Tron 메시지가 stuck 된 과정과 교훈
- [`docs/05-hypothesis-testing.md`](docs/05-hypothesis-testing.md) — 원인을 분리하기 위한 체계적 실험
- [`docs/06-evidence-and-data.md`](docs/06-evidence-and-data.md) — 트랜잭션 해시, 수수료 견적, registry 데이터

### Part 3 — 비교

- [`docs/07-protocol-comparison.md`](docs/07-protocol-comparison.md) — LayerZero, Wormhole, CCIP, Stargate, Defiway 비교
- [`docs/08-fee-model-comparison.md`](docs/08-fee-model-comparison.md) — 각 protocol API에서 가져온 실제 수수료
- [`docs/09-why-no-single-protocol-fits.md`](docs/09-why-no-single-protocol-fits.md) — 시장 갭 분석

### Part 4 — 방향 전환

- [`docs/10-mccp-architecture.md`](docs/10-mccp-architecture.md) — 자체 운영 protocol 설계
- [`docs/11-fee-policy.md`](docs/11-fee-policy.md) — 가변 수수료 모델
- [`docs/12-block-explorer-design.md`](docs/12-block-explorer-design.md) — scan.molepin.com 아키텍처
- [`docs/13-security-model.md`](docs/13-security-model.md) — 멀티시그, validator, 점진적 분산화
- [`docs/14-roadmap.md`](docs/14-roadmap.md) — Phase 1부터 Phase 4까지

### Part 5 — 부록

- [`docs/A1-contract-addresses.md`](docs/A1-contract-addresses.md) — 검증 링크 포함 전체 배포 주소
- [`docs/A2-scripts-reference.md`](docs/A2-scripts-reference.md) — 배포 및 설정 스크립트
- [`docs/A3-glossary.md`](docs/A3-glossary.md) — 사용된 용어 정리
- [`docs/A4-references.md`](docs/A4-references.md) — 외부 출처 및 registry API
- [`docs/A5-changelog.md`](docs/A5-changelog.md) — 버전 이력과 예정된 업데이트

---

## 요약 — 이 trail이 증명하는 것

각각 문서로 뒷받침되는 반증 가능한 주장들:

1. **LayerZero V2 EVM↔EVM은 안정적으로 작동한다.** BSC → Polygon이 58초 만에 $0.42에 전달됨 (성공 트랜잭션 해시 1건 문서화).

2. **LayerZero V2 BSC↔Tron은 신규 OApp에 대해 안정적으로 작동하지 않는다.** 두 건의 전송이 LayerZero Labs DVN의 WAITING 상태로 5시간 이상 INFLIGHT 상태로 정체 (트랜잭션 2건 문서화).

3. **Polygon→Tron은 명시적 DVN 설정 후에도 BSC→Polygon의 760배 수수료를 견적**받음 — 동일한 OApp에서. 기본 DVN 설정의 사실상 pathway 거부를 시사.

4. **Ethena USDe ($5B 자산)는 LayerZero OFT를 통해 TON에서 성공적으로 운영 중** — LayerZero 자체 metadata API로 확인. 충분히 큰 프로젝트에는 TON 지원이 실제로 작동함을 증명.

5. **Tron + Solana + TON을 자체 토큰 통합 가능하게 지원하는 production-ready protocol은 시장에 없다.** 각 protocol별로 문서화된 갭 있음.

6. **자체 운영 cross-chain protocol은 스마트 컨트랙트와 백엔드 경험이 있는 팀에게 기술적으로 실현 가능**하다. Relayer 1대로 일일 1,000건 이상 메시지를 여유롭게 처리 가능.

---

## 왜 이게 중요한가

Cross-chain 문서는 protocol 마케팅이 지배합니다. 이 저장소는 그 반대입니다 — 실제로 출시하려고 했을 때 무엇이 일어나는지에 대한 엔지니어링 로그.

Tron, TON, Solana 포함을 목표로 하는 다른 팀에게도 동일한 패턴이 적용될 것입니다. 우리가 28시간을 들여 알아낸 것을 절약해드릴 수 있기를 바랍니다.

---

## 라이선스

이 저장소는 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 라이선스 하에 공개됩니다. 출처를 표기하면 자유롭게 공유 및 응용할 수 있습니다.

`sourcecode/`의 스마트 컨트랙트 소스 코드는 MIT 라이선스를 따릅니다 (개별 파일 참조).

---

## 연락처

- GitHub Issues: 질문, 재현 시도, 정정 환영
- 도메인: molepin.com (메인), scan.molepin.com (블록 탐색기, 계획 중)
