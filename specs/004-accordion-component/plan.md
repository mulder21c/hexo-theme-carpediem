# Implementation Plan: Accordion UI Component

**Branch**: `004-accordion-component` | **Date**: 2026-12-05 | **Spec**: [spec.md](./spec.md)  
**Feature directory**: `specs/004-accordion-component` (`.specify/feature.json` 지정)  
**Constitution**: 1.1.0

## Summary

합성형 Accordion과 독립 항목, 단일·다중 열림 그룹을 구현한다. React `renderToStaticMarkup`으로 초기 HTML을 만들고 TypeScript 기반 별도 DOM manager가 상호작용을 담당하며, SCSS Modules와 기존 테마 토큰을 사용한다. Storybook에 표시하는 각 Accordion은 Header–Panel 쌍을 최소 2개 포함한다. 그룹 예제의 각 Group에도 최소 2쌍을 두고, 독립 항목 예제에는 Group 밖 Item을 최소 2개 둔다. 이 수량은 Storybook 예제에만 적용하며 제품 API의 단일 Item 지원을 제한하지 않는다.

## Technical Context

**Language/Version**: TypeScript 5.x, Node.js 20+, ES2020, Hexo 스크립트 CommonJS  
**Primary Dependencies**: React/React DOM 19.x, classnames, react-icons; 신규 런타임 의존성 없음  
**Storage**: Hexo 정적 HTML; 현재 상호작용 상태는 manager 메모리와 DOM에 반영, 영속 저장 없음  
**Testing**: Vitest 4 unit 및 coverage, Storybook `play` + Playwright Chromium·Firefox·WebKit, 실제 Hexo 렌더 통합 테스트  
**Target Platform**: 최신 안정 Chrome, Edge, Firefox, Safari; 테스트 엔진 통과와 실제 제품 검증은 구분  
**Project Type**: Hexo SSR 테마의 재사용 가능한 molecule 및 별도 클라이언트 런타임  
**Performance Goals**: 전환 기본 설정 200ms, easing `ease-out`; 실제 경과 시간 보장은 아님  
**Constraints**: hydration·React state·운영 JSX 이벤트 없음; 초기 HTML에 열린 상태 반영; 320 CSS px 이상 검증; 새 런타임 의존성 금지  
**Scale/Scope**: 페이지 내 복수 Accordion, 각 Accordion에 복수 Group 및 독립 Item; 동적 Item 추가·제거는 범위 밖

## Constitution Check

기준: [constitution 1.1.0](../../.specify/memory/constitution.md). 설계 전·후 모두 위반을 의도하지 않는다. 아래는 설계상 게이트이며 구현 결과의 통과를 주장하지 않는다.

| 원칙            | 게이트 및 확인 방법                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| I SSR           | 순수 함수형 렌더, browser global은 클라이언트 진입 후 사용; `renderToStaticMarkup` 및 JS 없는 초기 HTML 테스트                                                                                                                                                                                                                                                                                                                                                                                              |
| II 접근성       | button과 heading, ARIA 관계, 이름·키보드·포커스·숨김·대비·forced colors를 unit과 실제 브라우저에서 검증; 기본 테마는 일반 텍스트 4.5:1, WCAG 큰 텍스트 3:1, 포커스 표시와 인접 색상 3:1 이상 및 해당하는 비텍스트 대비 기준을 적용; forced colors에서는 시스템 색상, 헤더 콘텐츠, 표시되는 아이콘과 2px 포커스 외곽선을 명세 §6에 따라 확인; 헌법의 WCAG 2.1 AA 필수 기준을 유지하고 Accordion에 WCAG 2.2 AA 평가를 추가하되 포커스 가림 2.4.11은 평가하지 않으므로 2.2 AA 전체 적합 여부는 미확인으로 기록 |
| III 타입        | strict 유지, `any` 금지, 공개 Props는 `type.d.ts`, 공개 유틸 반환 타입 명시                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| IV 구조         | molecule에 TSX, SCSS Module, 타입, story와 각 render/helper/ui 테스트 배치; 계층 의존성 준수                                                                                                                                                                                                                                                                                                                                                                                                                |
| V 상태          | production React는 props만 사용; manager가 초기화 이후 상태·이벤트를 소유                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| VI 품질         | 구조 검증, 상태 전이, DOM 수명주기와 표시 계산의 책임 분리                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| VII 품질 게이트 | `npm run lint`, `npm test`, 3개 엔진 Storybook, Storybook build 및 요구된 SSR/접근성 검증; 크기·외형·레이아웃·대비·강제 색상 조건도 세 엔진에서 각각 확인하고 재현 불가 항목은 엔진·이유와 함께 미검증으로 기록; 최종 검증 문서 작성 후 `.prettierignore`의 `specs/` 제외를 우회해 해당 문서를 별도 검사                                                                                                                                                                                                    |
| VIII TDD        | 각 변경 단위마다 실패하는 unit test 확인 → 최소 구현 → 리팩터링; 변경 기능 범위 Vitest coverage 80% 이상                                                                                                                                                                                                                                                                                                                                                                                                    |

명세는 펼침 애니메이션 중 포커스가 일시적으로 완전히 가려질 수 있음을 명시한다. 전환 완료 전에 패널 내부로 키보드 포커스가 이동할 수 있는지와 이동 때문에 전환이 변경·중단되지 않는지를 확인한다. 포커스 가림 기준 2.4.11은 평가하지 않으므로 WCAG 2.2 AA 전체 적합 여부는 미확인으로 기록한다.

즉시 완료가 필요한 전환은 관련 이벤트 처리 중 전환 중단과 마지막 열림·접근성 상태를 확인하고, 시각적 결과는 변경이 반영되는 다음 렌더링 기회에서 확인한다. 실제 화면 출력까지의 시간 보장은 두지 않는다. 일반적인 애니메이션은 명세 §4.3을 따른다.

## Project Structure

### Documentation

```text
specs/004-accordion-component/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── traceability.md
└── contracts/
    ├── accordion.md
    └── runtime-and-rendering.md
```

실행 순서와 검증 작업은 [tasks.md](./tasks.md)에 기록한다.

### Source Code

```text
components/molecules/Accordion/   # 신규 TSX, type.d.ts, helper, ui, SCSS, stories, __tests__
components/atoms/Icon/            # 기존 아이콘과 IconName 재사용
scripts/renderers/tsx-renderer.js # Hexo 정적 SSR 경로
components/molecules/Accordion/__tests__/      # Accordion 관련 SSR 통합 테스트 및 브라우저 검증
source/css/                       # 기존 테마 토큰 재사용
.storybook/preview.tsx            # 실제 Accordion UI 모듈 로드
vitest.config.ts                  # Storybook 세 브라우저 엔진
```

**Structure Decision**: UI는 기존 atomic design 아래 molecule로 배치한다. Hexo 페이지에서 자동 패널 ID는 React `useId`와 아코디언용 prefix로 생성하며, 페이지 전체의 ID 중복 방지는 콘텐츠 작성자 또는 해당 스크립트가 담당한다. 페이지 전체 충돌 검사나 자동 수정은 제공하지 않는다. Hexo 외부에서 정적 렌더링한 조각을 다른 HTML과 조합하는 사용 방식은 지원 범위에 포함하지 않는다.

## Phase 0: Research

[research.md](./research.md)에 렌더링, ID, 숨김·인쇄, 상태 수명주기, 표시와 테스트 설계 및 대안을 기록한다. 나머지 미해결 체크리스트 항목은 사용자와 차례로 결정한다.

## Phase 1: Design

1. [data-model.md](./data-model.md)에 구조·상태·소유권 및 전이를 정의한다.
2. [accordion.md](./contracts/accordion.md)와 [runtime-and-rendering.md](./contracts/runtime-and-rendering.md)에 공개 합성 API, SSR·manager 경계와 검증을 정의한다.
3. [quickstart.md](./quickstart.md)에 TDD 순서, 예제 수량, 3개 엔진과 수동 접근성 검증을 기록한다.
4. Codex agent context 갱신 스크립트를 실행하고 기존 수동 내용을 보존한다.
5. [traceability.md](./traceability.md)에 각 수용 기준과 관련 기능 요구사항·성공 기준의 연결 및 직접 연결이 없는 항목을 기록한다.

## Phase 2: Implementation Sequence

AC-028은 T010에서 같은 form·name의 Panel 내부 라디오와 외부 라디오를 사용해 닫힌 동안의 외부 선택 변경, 재열기 후 현재 선택 상태 및 기존 DOM 유지를 단위 테스트한다. C1의 실제 빌드 검증은 구조 helper 연결 후 T029에서 수행한다. 격리된 Hexo 사이트에서 `--bail` 없는 `hexo generate`로 정상 구성의 성공·생성 HTML과 Panel 누락, 단일 열림 그룹의 복수 `defaultOpen`, 빈 ID 각각의 Accordion 오류 진단·실패 종료를 확인한다. 환경 오류나 시간 초과는 해당 구성 오류로 인한 실패의 증거가 아니며, 네 사례 중 미검증이나 실패가 남으면 US4 독립 검증을 통과로 처리하지 않는다. 기본 빌드가 요구대로 실패하지 않을 경우 원인을 확인하고 필요한 수정은 실패 unit 테스트부터 별도 TDD 주기로 진행한다.

SC-003의 조작 범위는 사용자의 선택에 따라 T039에서 9개 size·variant 조합 각각의 포인터·`Enter`·`Space` 열기와 닫기 `play`를 작성하고 T042에서 Chromium·Firefox·WebKit 각각으로 실행한다. 각 조작의 Panel 표시와 `aria-expanded`를 확인하고, 키보드 조작 시 헤더 포커스를 확인한다. 엔진·조합·입력별 결과와 미검증 사유를 기록하며 실패나 미검증을 SC-003 통과로 처리하지 않는다. 기존 T014의 헤더 영역별 포인터·터치 검증은 별도로 유지한다. Phase 8은 US1–US4와 US5 구현 작업 T033–T040 및 세 엔진 설정 완료 후 시작한다. US5 독립 검증 완료는 선행 조건이 아니며 T042의 조합별 실행과 T043–T044 등 해당 표시 환경 검증을 포함한 US5 독립 검증이 모두 통과한 뒤 판정한다.

사용자 결정에 따라 US4는 US1·US2 완료 후 시작할 수 있으며 US3 완료를 기다리지 않는다. 아래 3–5번은 시나리오별 설명이며 번호가 모든 작업의 선후 관계를 뜻하지 않는다. US4의 T027 → T028 → T029 → T030 순서를 지키고 T030을 완료한 뒤 T034·T038을 진행한다. US4 전체 완료를 US5 시작의 조건으로 두지 않는다. 공통 기반과 US1·US3 등 해당 선행 조건을 충족하면 T030 전에도 T033을 진행할 수 있다. 공유 파일을 수정하거나 실패 테스트 상태를 공유하는 작업은 병렬로 실행하지 않고 각 TDD 주기를 완료한다.

1. 준비 작업 후 manager의 초기화·중복 소유·정리 기반을 T003–T006에서 실패 unit test부터 구현한다. 각 기능 주기의 리팩터링 후 전체 unit 테스트 통과와 변경 범위 coverage 조건을 확인한다.
2. US1에서 SSR 초기 상태와 ID 연결, 독립 항목의 조작·DOM 유지 및 실제 manager 연결을 완성한다. T012에서 기존 Icon을 사용한 기본 `FiChevronDown`과 명세의 헤더 안쪽 여백을 준비하고 T013 예제에 실제 아이콘과 콘텐츠·아이콘에 겹치지 않는 양의 면적을 가진 여백을 포함한다. T013의 Storybook play에서 포인터와 `Enter`·`Space`를, 이어 T014에서 세 엔진의 좌표 기반 포인터·터치로 콘텐츠·표시 아이콘·안쪽 여백을 각각 검증한다. T015 후 T016에서 격리된 실제 Hexo 빌드 페이지의 JavaScript 비활성화·운영 번들 로드 실패·정상 로드 대조군을 검증한다. 어느 터치 엔진·영역이나 실제 빌드 조건이라도 확인하지 못하면 사유와 함께 미검증으로 기록하고 US1 전체 독립 검증을 통과로 처리하지 않는다.
3. US2에서 그룹 상태와 안정 상태 복원을, US3에서 키보드·포커스 및 접근성 구조를 구현한다. 각 작업은 실패 테스트부터 시작하며 앞 단계의 공통 기반을 사용한다.
4. US4에서 구조 helper의 ID·자식 검증을 전용 unit test부터 T027–T028 순서로 구현하고, 컴포넌트 구조 오류 테스트와 helper 연결을 T029의 별도 TDD 주기로 완료한다. 이어 공통·개별 아이콘 교체와 숨김을 포함한 공개 설정·타입·작성자 안내를 다룬다. 선행 구현된 기본 아이콘과 여백은 회귀 검증하며 아직 구현하지 않은 계약은 실패 테스트부터 확장한다.
5. US5에서 전환·복원과 표시 props, SCSS 외형·가시 항목 경계·테마·반응형 및 인쇄를 구현한다. T039에서 긴 콘텐츠와 이미지 로드·뷰포트 변경 예제를 준비하고 T044의 Playwright 자동 검증에서 Chromium·Firefox·WebKit마다 이미지 로드와 실제 뷰포트 너비 변경을 각각 재현한다. 각 사례에서 마지막 요청이 열림과 닫힘인 경우를 확인한다. 마지막 전환 및 콘텐츠·레이아웃 변경이 반영된 뒤 열린 패널의 필요 높이, Accordion으로 인한 세로 잘림·내부 스크롤 부재와 닫힌 패널의 접힘, 각 요청에 맞는 헤더 접근성 상태를 판정한다. 이미지 로드·콘텐츠 크기 변화와 실제 페이지의 뷰포트 변경을 확인하고, 엔진·변화 사례·마지막 요청 상태별 결과나 미검증 사유를 기록한다. 실패나 미검증이 있으면 US5 독립 검증을 통과로 처리하지 않는다. 작성자 책임인 가로 넘침은 허용한다.
6. T033의 단위 테스트에서 양방향 재요청이 이전 완료 없이 반대 전환 목표를 설정하는지 확인한다. 전환 구현 후 T039에서 실제 manager를 사용하는 Storybook 반복 조작 `play`를 작성한다. 펼침 중 접기와 접힘 중 펼치기의 두 번째 조작이 전환 완료 전에 발생하고 이전 완료를 기다리지 않은 실제 반대 방향 움직임이 시작되는지, 마지막 요청에 따른 표시·접근성 상태가 유지되는지 확인한다. T042에서 세 엔진으로 실행하며 움직임을 확인할 수 없는 엔진은 이유와 함께 미검증으로 기록한다. 취소된 전환의 완료 이벤트나 실제 화면 출력까지의 경과 시간은 보장하지 않는다. 최소 쌍 수를 지키는 Storybook 예제에서 실제 manager의 play를 세 엔진으로 실행하고 T014의 좌표 기반 검증을 T042에서 최종 회귀로 반복한다. 크기·외형·레이아웃과 대비·강제 색상 조건도 세 엔진에서 각각 확인하고 재현 불가 항목을 미검증으로 기록한다.
7. 전체 lint·unit·coverage·Storybook build와 실제 출력 통합 검증을 수행한다. T038에서 인쇄 검증을 준비하고 T044에서 최종 회귀를 수행한다. 실제 인쇄와 PDF 각각에서 화면의 열림·닫힘과 관계없이 표시되는 기본 아이콘과 교체 아이콘이 펼침 방향인지, 공통 또는 Header 개별 설정에 의해 숨겨진 아이콘이 출력되지 않는지 확인한다. 작성자 숨김과 출력 전후 화면 상태도 유지한다. 인쇄 검증 명령은 자체 Storybook 서버를 시작하고 준비를 확인한 후 검증하며 성공·실패 시 종료한다. 실제 인쇄와 PDF 출력 증거를 구분하고 확인할 수 없는 출력은 미검증으로 기록한다. T016의 실제 Hexo 빌드 페이지 검증은 T044에서 최종 회귀로 다시 실행하며 사용자 사이트 및 기존 출력은 변경하지 않는다.
8. 수용 기준 추적 및 검증 결과 문서의 최종 기록 후 두 문서에 별도 Prettier 검사를 실행한다. 검사 결과를 기록하기 위해 문서를 다시 수정하면 검사도 다시 실행한다.

## Complexity Tracking

정당화가 필요한 계획상 헌법 위반 없음. 페이지 전체의 ID 유일성은 작성자 또는 해당 스크립트의 책임이며 자동 생성값의 모든 충돌을 방지한다고 가정하지 않는다.
