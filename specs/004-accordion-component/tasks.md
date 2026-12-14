# Tasks: Accordion UI Component

**Input**: [spec.md](./spec.md), [plan.md](./plan.md), [data-model.md](./data-model.md), [contracts](./contracts/), [research.md](./research.md), [quickstart.md](./quickstart.md)

**Constitution**: 1.1.0

**대상**: `specs/004-accordion-component` · 브랜치 `004-accordion-component` · TypeScript / React 정적 SSR / SCSS Modules

**규칙**: 각 기능 단위는 실패하는 테스트 작성 및 실패 확인 → 최소 구현 → 통과 확인 → 리팩터링 → 전체 unit 테스트 통과 확인을 한 작업 안에서 완료한다. 각 기능 작업의 승인 전 새로 만들거나 수정한 기능 범위의 Vitest coverage가 80% 이상인지 확인한다. 이미 구현된 동작에 대한 회귀·통합 검증은 통과할 수 있으며 인위적으로 실패시키지 않는다. 테스트 대상마다 아직 구현하지 않은 동작부터 작은 주기로 진행한다. `[P]`는 선행 조건이 충족되고 파일이나 테스트 상태를 공유하지 않는 작업만 표시한다. 예제의 두 쌍 제한은 Storybook에만 적용한다.

## Phase 1: Setup

- [X] T001 [P] `vitest.config.ts`에서 기존 unit 프로젝트를 유지하면서 Storybook 브라우저 인스턴스를 Chromium·Firefox·WebKit으로 구성하고 세 엔진을 별도로 실행할 수 있도록 설정한다.
- [X] T002 [P] `components/molecules/Accordion/` 및 `components/molecules/Accordion/__tests__/`를 만들고 기존 molecule·UI manager·Storybook 관례와 신규 런타임 의존성 금지 조건을 확인한다.

## Phase 2: Foundational — manager 소유권과 수명주기

**완료 조건**: 모든 사용자 시나리오에서 재사용할 root 단위 소유권·정리 계약을 검증한다. 항목 표시와 조작의 기능 테스트는 각 사용자 시나리오에서 추가한다.

- [X] T003 `components/molecules/Accordion/__tests__/accordion.ui.lifecycle.test.ts`에 대상 선택과 SSR에서 안전한 초기화의 실패 테스트를 작성·확인하고, `components/molecules/Accordion/accordion.ui.ts`에 최소 manager를 구현해 RED → GREEN → REFACTOR 및 전체 테스트 통과를 완료한다.
- [X] T004 `components/molecules/Accordion/__tests__/accordion.ui.lifecycle.test.ts`에 bootstrap 전체 검증, 실패 시 원본 보존·재시도와 성공 후 속성 제거의 실패 테스트를 추가하고, `components/molecules/Accordion/accordion.ui.ts`에 해당 처리를 구현해 TDD 주기를 완료한다.
- [X] T005 `components/molecules/Accordion/__tests__/accordion.ui.lifecycle.test.ts`에 root 중복 소유, 동일 root 재초기화, destroy·자원 정리 및 재등록의 실패 테스트를 추가하고, `components/molecules/Accordion/accordion.ui.ts`의 소유권·수명주기를 구현해 TDD 주기를 완료한다.
- [X] T006 `components/molecules/Accordion/__tests__/accordion.ui.global.test.ts`에 브라우저 전역 노출·호환 전역 재사용·비호환 전역 보존과 기본 인스턴스 미생성의 실패 테스트를 작성하고, `components/molecules/Accordion/accordion.ui.ts`와 `components/molecules/Accordion/type.d.ts`에 전역 노출과 공개 manager 타입을 구현해 TDD 주기를 완료한다.

## Phase 3: User Story 1 — 필요한 본문 열기와 접기 (P1) 🎯

**목표**: 초기 HTML의 열린 상태와 접힌 상태를 제공하고, 사용자가 헤더 전체로 본문을 열고 닫는다.

**독립 검증**: 초기 설정이 다른 독립 항목의 정적 상태와 패널 DOM 유지, 포인터·터치·키보드 조작을 확인한다. T013의 기본 조작 `play`와 T014의 좌표 기반 포인터·터치 검증은 Chromium·Firefox·WebKit에서 각각 완료해야 한다. 특히 T014의 터치 검증이 어느 한 엔진에서라도 실패하거나 미검증이면 US1 전체 독립 검증을 통과로 처리하지 않는다. T015까지의 기반을 갖춘 뒤 T016에서 격리된 실제 Hexo 빌드 페이지의 JavaScript 비활성화·운영 번들 로드 실패·정상 로드 대조군도 확인해야 한다. 실행하지 못한 조건은 사유를 기록하고 US1 전체 검증을 통과로 처리하지 않는다. 단일 Item 유효성은 unit fixture에서 검증한다.

- [X] T007 [US1] `components/molecules/Accordion/__tests__/index.ssr.test.tsx`에 `renderToStaticMarkup` 기본 접힘·`defaultOpen` 및 Panel DOM 유지의 실패 테스트를 작성하고, `components/molecules/Accordion/index.tsx`와 `components/molecules/Accordion/type.d.ts`에 root·Item·Header·Panel 기본 구조와 초기 상태를 구현해 TDD 주기를 완료한다.
- [X] T008 [US1] `components/molecules/Accordion/__tests__/accordion.ui.toggle.test.ts`에 헤더 활성화, 독립 Item 열림·닫힘과 접근성 상태의 실패 테스트를 작성하고, `components/molecules/Accordion/accordion.ui.ts`에 입력 및 상태 갱신을 구현해 TDD 주기를 완료한다.
- [X] T009 [US1] `components/molecules/Accordion/__tests__/index.ssr.test.tsx`에 `aria-expanded`·`aria-controls`, 자동 `useId`와 prefix의 트리 내 구분 및 지정 ID 보존의 실패 테스트를 추가하고, `components/molecules/Accordion/index.tsx`에 Panel ID와 헤더 연결을 구현해 TDD 주기를 완료한다.
- [X] T010 [US1] `components/molecules/Accordion/__tests__/accordion.ui.toggle.test.ts`에 Panel DOM 및 폼 현재 상태 보존의 실패 테스트를 추가한다. AC-028에 따라 같은 form과 name을 가진 Panel 안 라디오 A와 밖 라디오 B를 준비하고, A 선택 → Panel 닫기 → B 선택 후 A의 선택 해제 → Panel 다시 열기의 순서에서 기존 A DOM의 동일성과 A 선택 해제·B 선택 상태를 확인한다. `components/molecules/Accordion/accordion.ui.ts`에 접기·펼치기 시 상태가 유지되도록 구현해 TDD 주기를 완료한다.
- [X] T011 [US1] `components/molecules/Accordion/__tests__/accordion-ssr.integration.test.ts`에 실제 Hexo 정적 렌더러 경로의 최초 HTML과 `defaultOpen` 상태 검증을 추가한다. 정적 HTML 검사와 별개로 JavaScript 비활성화·런타임 로드 실패 및 정상 대조군의 실제 빌드 페이지 검증은 T015 이후 T016에서 수행한다. 새 결함을 발견해 기능을 수정할 경우 실패 테스트부터 별도 TDD 주기를 완료한다.
- [X] T012 [US1] `components/molecules/Accordion/__tests__/index.ssr.test.tsx`에 헤더 전체 조작 영역, 기존 Icon을 사용한 기본 `FiChevronDown`의 출력과 헤더 버튼 안의 배치, 접힌 Panel 표시 계층에 대한 실패 테스트를 작성하고 실패를 확인한다. `components/molecules/Accordion/index.tsx`와 `components/molecules/Accordion/index.module.scss`에 해당 구조와 기본 아이콘 및 헤더 좌우 `--spacing-md`·상하 `--spacing-sm` 안쪽 여백을 최소 구현하고 작성자 지정 Panel 숨김을 보존한다. 리팩터링 후 전체 unit 테스트를 통과시킨다. 실제 여백의 존재와 조작 영역은 T014에서 브라우저로 검증한다. 아이콘 교체·숨김과 나머지 외형은 후속 작업에서 확장한다.
- [X] T013 [US1] `components/molecules/Accordion/index.stories.tsx`에 독립 Item 두 쌍 이상으로 열린 상태·닫힌 상태 예제를 작성하고 실제 `components/molecules/Accordion/accordion.ui.ts` manager를 직접 불러 생성·정리한다. T014의 대상 예제는 T012의 실제 기본 아이콘을 표시하며 콘텐츠·아이콘에 겹치지 않는 양의 면적을 가진 실제 헤더 안쪽 여백을 포함한다. 기본 조작 `play`에 포인터와 키보드 `Enter`·`Space` 각각의 열기·닫기, 대응 Panel 및 `aria-expanded` 상태 검증을 명시하고 Chromium·Firefox·WebKit에서 각각 실행한다. 콘텐츠·표시 아이콘·안쪽 여백의 좌표 기반 포인터·터치 확인은 다음 T014에서 수행한다.
- [X] T014 [US1] `components/molecules/Accordion/__tests__/touch-check.mjs`에 T013의 Storybook 예제를 대상으로 한 좌표 기반 브라우저 검증을 추가한다. 한 명령 `node components/molecules/Accordion/__tests__/touch-check.mjs`이 빈 로컬 포트에 자체 Storybook 서버를 시작하고 준비·자식 프로세스 생존을 확인한 후 Chromium·Firefox·WebKit을 각각 실행하며, 성공·실패·중단 시 소유한 서버와 브라우저를 종료한다. 각 엔진의 `hasTouch: true` 브라우저 context에서 Playwright `touchscreen.tap`과 포인터 좌표 조작으로 헤더 콘텐츠, 표시 아이콘, 콘텐츠·아이콘과 겹치지 않는 안쪽 여백을 각각 확인한다. 각 조작 뒤 대응 Panel과 `aria-expanded`의 열림·닫힘 상태가 한 번 전환되는지 확인하고 다른 독립 항목의 상태가 유지되는지 확인한다. 실행한 엔진·입력·영역별 결과를 `specs/004-accordion-component/verification.md`에 기록하고, 불가능한 조합은 엔진·이유와 함께 미검증으로 남긴다. 터치의 어느 엔진·영역이든 실패하거나 미검증이면 US1 전체 독립 검증을 통과로 처리하지 않는다. 브라우저 에뮬레이션 결과와 실제 터치 기기의 결과는 구분한다. 결함 수정은 실패 unit test부터 별도 TDD 주기로 진행한다.
- [X] T015 [US1] `.storybook/preview.tsx`에 실제 `components/molecules/Accordion/accordion.ui.ts` 모듈을 로드하고, 운영 UI 번들 경로 `scripts/filters/ui-bundler.js`와 소비자별 명시적 manager 생성 계약이 연결되는지 확인한다.
- [X] T016 [US1] T012의 표시 계층과 T015의 운영 번들 연결이 준비된 후 `components/molecules/Accordion/__tests__/no-js-check.mjs`와 격리된 Hexo fixture를 마련해 실제 Hexo 빌드의 HTML·CSS·운영 번들을 로컬로 제공하고 `node components/molecules/Accordion/__tests__/no-js-check.mjs`로 AC-133을 검증한다. 스크립트는 격리된 작업 공간의 테마 복사본을 빌드하고 사용 가능한 Hexo 설치를 찾거나 `--hexo-root`로 지정받으며, 소유한 서버·브라우저와 임시 작업 공간을 종료·정리한다. JavaScript 비활성화, JavaScript 활성화 중 해당 페이지가 실제 요청한 운영 UI 번들 차단, 정상 로드 후 소비자가 manager를 명시적으로 생성하는 대조군을 별도 브라우저 context에서 실행한다. 처음 두 경우 열린·닫힌 표시와 `aria-expanded`·Panel 연결을 확인하고 닫힌 헤더 활성화 후 상태가 유지되는지 확인한다. 번들 차단 조건에서는 요청과 실패가 실제 발생했는지도 확인한다. 대조군은 번들 로드·초기화 및 토글 성공을 확인한다. 각 조건의 엔진·요청 실패·초기화·결과를 `specs/004-accordion-component/verification.md`에 기록하고 실행할 수 없는 조건은 이유와 함께 미검증으로 남긴다. 사용자 Hexo 사이트와 기존 출력은 수정하지 않는다. 정적 렌더러 결과와 실제 빌드·브라우저 결과를 구분하며, 실제 빌드 세 조건 중 미검증이 남으면 US1의 전체 독립 검증을 통과로 처리하지 않는다. 새 결함 수정은 실패 테스트부터 별도 TDD 주기로 진행한다.

## Phase 4: User Story 2 — 그룹과 독립 항목 구성 (P1)

**목표**: 하나의 Accordion에 단일 열림 그룹·다중 열림 그룹·독립 항목을 섞어도 상태를 격리한다.

**독립 검증**: 그룹별 두 Item 이상과 그룹 밖 두 Item 이상의 fixture에서 단일·다중 열림, 전체 접힘, 서로 다른 그룹과 Accordion 사이의 상태 격리 및 초기화 지연을 확인한다.

- [X] T017 [US2] `components/molecules/Accordion/__tests__/accordion.ui.group.test.ts`에 단일·다중 그룹, 독립 항목·그룹 간 격리 및 전체 접힘의 실패 테스트를 작성한다. 서로 다른 Accordion root 두 개를 초기화하고 한쪽의 그룹과 항목 조작이 다른 쪽의 상태를 변경하지 않는지도 확인한다. `components/molecules/Accordion/__tests__/index.ssr.test.tsx`에 다중 열림 그룹에서 둘 이상의 `defaultOpen`이 최초 HTML에 반영되는 실패 테스트를 추가한다. `components/molecules/Accordion/index.tsx`, `components/molecules/Accordion/type.d.ts`, `components/molecules/Accordion/accordion.ui.ts`에 그룹 구조와 상태를 구현해 TDD 주기를 완료한다.
- [X] T018 [US2] `components/molecules/Accordion/__tests__/accordion.ui.restore.test.ts`에 안정된 상태의 bfcache 복원 시 마지막 열림·접근성 유지 실패 테스트를 작성하고, `components/molecules/Accordion/accordion.ui.ts`에 복원 처리를 구현해 TDD 주기를 완료한다. 전환 도중 복원은 T035, 복원 후 아이콘 표시는 T037에서 다룬다.
- [X] T019 [US2] `components/molecules/Accordion/__tests__/accordion.ui.group.test.ts`에 숨긴 열린 항목과 표시 복구 시 단일 그룹 규칙의 실패 테스트를 추가하고, `components/molecules/Accordion/accordion.ui.ts`에 숨김과 무관한 그룹 상태를 구현해 TDD 주기를 완료한다.
- [X] T020 [US2] `components/molecules/Accordion/__tests__/accordion.ui.group.test.ts`에 초기 항목의 지연 준비, 준비 전 입력과 이미 반영된 사용자 선택 보존의 실패 테스트를 추가한다. 다중 열림 그룹에서 최초 HTML부터 열린 A와 B 중 A를 사용자가 닫은 뒤 B가 늦게 준비되어도 A는 닫힌 채, 조작하지 않은 B는 열린 채 유지되는 사례를 포함한다. `components/molecules/Accordion/accordion.ui.ts`에 해당 처리를 구현해 TDD 주기를 완료한다.
- [X] T021 [US2] `components/molecules/Accordion/index.stories.tsx`에 각 그룹 최소 두 쌍, 독립 항목 최소 두 쌍인 혼합 예제와 단일·다중·그룹 간 격리 `play` 검증을 추가한다.

## Phase 5: User Story 3 — 접근 가능한 탐색 (P1)

**목표**: 헤더 이름·상태·관계를 전달하고 키보드와 보조 기술로 패널을 탐색한다.

**독립 검증**: 텍스트 및 이름 있는 아이콘 전용 헤더를 포함한 fixture에서 방향키·Home·End, 닫힌 Panel의 Tab 제외 및 닫기 전 포커스 이동을 확인한다.

- [X] T022 [US3] `components/molecules/Accordion/__tests__/accordion.ui.keyboard.test.ts`에 방향키 순환, Home·End, 조합키와 기본 동작 차단의 실패 테스트를 작성하고, `components/molecules/Accordion/accordion.ui.ts`에 키보드 탐색을 구현해 TDD 주기를 완료한다.
- [X] T023 [US3] `components/molecules/Accordion/__tests__/index.accessibility.test.tsx`에 제목 수준, 콘텐츠의 접근 가능한 이름, Panel ID 연결 및 자동 `role="region"` 미부여 중 새로 구현할 계약의 실패 테스트를 작성하고, `components/molecules/Accordion/index.tsx`에 접근성 마크업을 구현해 TDD 주기를 완료한다. 이미 충족된 계약은 회귀 테스트로 확인한다.
- [X] T024 [US3] `components/molecules/Accordion/__tests__/accordion.ui.keyboard.test.ts`에 닫기 전 포커스 복귀와 Panel 접근성·탭 순서 변경의 실패 테스트를 추가하고, `components/molecules/Accordion/accordion.ui.ts`에 해당 처리를 구현해 TDD 주기를 완료한다.
- [X] T025 [US3] `components/molecules/Accordion/__tests__/accordion.ui.keyboard.test.ts`에 `inert`·숨김·비활성 `fieldset`의 포커스 불가 헤더 탐색 제외 및 브라우저 예외의 실패 테스트를 추가하고, `components/molecules/Accordion/accordion.ui.ts`에 탐색 제외 처리를 구현해 TDD 주기를 완료한다.
- [X] T026 [US3] `components/molecules/Accordion/index.stories.tsx`에 텍스트와 이름 있는 아이콘 전용 헤더, 키보드·포커스·이름·상태를 확인하는 `play` 검증을 추가한다.

## Phase 6: User Story 4 — 유효한 구성과 설정 (P2)

**목표**: 명세에 맞는 합성 API를 제공하고 잘못된 구성은 정적 렌더 중 명확한 오류로 처리한다.

**독립 검증**: 유효한 배열·빈 Panel·단일 Item을 렌더하고 빈 그룹, 잘못된 부모, 누락·중복·역순 구조와 잘못된 ID를 각각 검증한다.

- [X] T027 [US4] `components/molecules/Accordion/__tests__/index.helper.test.ts`에서 ID 생략·유효한 ID 보존·빈 문자열·ASCII 공백 다섯 종류를 직접 검증하는 실패 테스트를 작성하고 실패를 확인한다. `components/molecules/Accordion/index.helper.ts`에 ID 검증을 최소 구현해 통과시킨 뒤 리팩터링하고 전체 테스트가 통과하는지 확인한다.
- [X] T028 [US4] `components/molecules/Accordion/__tests__/index.helper.test.ts`에 직접 구조 자식의 빈 root·그룹, 허용 부모·래퍼, 배열·무시 값·숫자·문자열, Header/Panel 순서·개수, 빈 Panel, 직접 중첩 및 단일 그룹의 복수 `defaultOpen` 경계에 대한 실패 테스트를 추가하고 실패를 확인한다. `components/molecules/Accordion/index.helper.ts`를 최소 확장해 통과시킨 뒤 리팩터링하고 전체 테스트가 통과하는지 확인한다. 간접 콘텐츠 내부 중첩 검사는 작성자 책임으로 남긴다.
- [X] T029 [US4] `components/molecules/Accordion/__tests__/index.structure.test.tsx`에 유효한 단일 Item·배열·빈 Panel과 잘못된 구조·ID의 렌더 결과 및 구성 오류를 검증하는 실패 테스트를 작성하고 실패를 확인한다. `components/molecules/Accordion/index.tsx`에 T027–T028의 helper를 연결해 통과시킨 뒤 리팩터링하고 전체 테스트가 통과하는지 확인한다. 이어 `components/molecules/Accordion/__tests__/accordion-build.integration.test.ts`에서 격리된 Hexo 사이트와 테마 복사본으로 `--bail` 없는 실제 `hexo generate`를 실행한다. 정상 구성은 종료 코드 0과 생성 HTML을, Panel 누락·단일 열림 Group의 복수 `defaultOpen`·빈 ID는 각각 해당 Accordion 오류 진단과 0이 아닌 종료 코드를 확인한다. 각 사례는 독립된 출력으로 실행해 이전 빌드 결과가 성공 증거가 되지 않게 한다. Hexo를 찾지 못하거나 시간 초과·다른 환경 오류가 발생하면 해당 사례를 미검증 또는 실패로 기록하며 구성 오류에 의한 정상적인 빌드 실패로 처리하지 않는다. 결과와 사유는 `specs/004-accordion-component/verification.md`에 기록하고 사용자 사이트와 기존 출력은 수정하지 않는다. 기본 빌드가 요구대로 실패하지 않으면 원인을 확인하고 필요한 기능 수정은 실패 unit 테스트부터 별도 TDD 주기로 수행한 뒤 실제 빌드를 다시 확인한다. 네 사례 중 미검증이나 실패가 남으면 US4 독립 검증을 통과로 처리하지 않는다.
- [X] T030 [US4] `components/molecules/Accordion/__tests__/index.props.test.tsx`에 공통·개별 아이콘 우선순위와 숨김, 직접 지정 ID 보존, 각 구조의 className 및 headingLevel 중 새로 구현할 계약의 실패 테스트를 작성하고 실패를 확인한다. `components/molecules/Accordion/index.tsx`의 T012 기본 Icon 연결을 해당 설정으로 최소 확장해 통과시킨 뒤 리팩터링하고 전체 테스트가 통과하는지 확인한다. 이미 구현한 기본 아이콘 출력은 회귀 검증한다.
- [X] T031 [US4] `components/molecules/Accordion/__tests__/type.test.ts`에 root·Group·Item·Header·Panel의 공개 타입과 허용 props에 관한 타입 검증을 추가한다. 새로 필요한 타입 계약은 실패를 먼저 확인하고 `components/molecules/Accordion/type.d.ts`를 최소 반영해 typecheck와 전체 unit 테스트를 통과시킨다. 이미 충족된 타입 계약은 회귀 검증으로 확인한다.
- [X] T032 [US4] `components/molecules/Accordion/index.stories.tsx`에 설정·콘텐츠 작성자 책임·ID 충돌 관리 및 유효한 구조 사용법을 문서화하고 모든 Accordion·각 Group·독립 항목의 예제별 최소 쌍 수를 유지한다.

## Phase 7: User Story 5 — 다양한 표시 환경 (P2)

**목표**: 세 크기와 세 외형, 테마 및 움직임 선호에서도 확정된 표시와 상태 전환을 제공한다.

**독립 검증**: 9개 크기·외형 조합을 좁은 화면과 테마에서 확인하고 긴 콘텐츠·이미지·전환 불가 및 reduced motion의 최종 상태를 확인한다. 각 조합의 포인터·`Enter`·`Space` 열기와 닫기는 T039에서 `play`로 작성하고 T042에서 세 엔진 각각으로 실행한다. 조합·입력·엔진 중 실패나 미검증이 있으면 SC-003을 통과로 처리하지 않는다. US5의 구현 작업 T033–T040 완료 후 Phase 8에 진입하며, US5 독립 검증은 T042의 조합별 실행과 T043–T044 등 해당 표시 환경 검증을 포함한 위 검증이 모두 통과한 뒤 완료한다. 실패나 미검증이 남으면 US5 독립 검증을 통과로 처리하지 않는다.

AC-126의 이미지 로드·화면 너비 변경 사례는 T039의 예제를 준비한 뒤 T044에서 세 엔진 자동 검증으로 판정한다. 어느 엔진·변화 사례·마지막 요청 상태라도 실패하거나 미검증이면 US5 독립 검증을 통과로 처리하지 않는다.

- [X] T033 [US5] `components/molecules/Accordion/__tests__/accordion.ui.transition.test.ts`에 전환 시간·easing과 반복 조작·늦은 완료 무효화의 실패 테스트를 작성한다. 펼침 중 접기와 접힘 중 펼치기 각각에서 이전 전환의 완료 이벤트·타이머를 발생시키지 않은 채 재요청을 처리하고 반대 방향의 새 전환 목표가 설정되는지 검증한다. 이전 완료를 기다렸다가 목표를 바꾸는 경우는 실패해야 한다. `components/molecules/Accordion/accordion.ui.ts`에 전환 및 마지막 요청 우선을 구현해 TDD 주기를 완료한다.
- [X] T034 [US5] T030을 완료한 뒤 `components/molecules/Accordion/__tests__/index.presentation.test.tsx`에 size·variant 기본값과 9개 조합의 마크업·className·아이콘 표시 중 새로 구현할 계약의 실패 테스트를 작성하고, `components/molecules/Accordion/index.tsx`와 `components/molecules/Accordion/type.d.ts`에 해당 props를 구현해 TDD 주기를 완료한다. T012·T030에서 이미 충족한 아이콘 계약은 회귀 검증한다. 나머지 실제 스타일·인쇄 결과는 T037–T038에서 다룬다.
- [X] T035 [US5] `components/molecules/Accordion/__tests__/accordion.ui.restore.test.ts`에 진행 중인 전환의 bfcache 복원 시 마지막 요청 상태 완성과 늦은 완료 무효화에 관한 실패 테스트를 추가하고, T033의 전환 기능을 사용하는 `components/molecules/Accordion/accordion.ui.ts`의 복원 처리를 확장해 TDD 주기를 완료한다.
- [X] T036 [US5] `components/molecules/Accordion/__tests__/accordion.ui.transition.test.ts`에 콘텐츠 높이 변화, reduced motion 변경, 0·무효 시간 및 이벤트 처리 중 즉시 완료의 실패 테스트를 추가하고, `components/molecules/Accordion/accordion.ui.ts`에 목표 높이 갱신·즉시 완료·자원 정리를 구현해 TDD 주기를 완료한다.
2026-12-14 변경: T037의 숨김 항목 제외 요구는 사용자의 결정에 따라 철회됐다. 구분선과 모서리는 DOM 순서에 따라 SCSS로 적용하며 숨김에 따른 재계산은 제공하지 않는다.

- [X] T037 [US5] `components/molecules/Accordion/__tests__/index.presentation.test.tsx`에 아직 구현하지 않은 표시 상태·아이콘의 마크업 및 클래스 연결에 대한 실패 unit 테스트를 추가한다. `components/molecules/Accordion/index.stories.tsx`에는 최소 쌍 수를 지키는 실제 브라우저 표시 검증을 추가해 세 크기·세 외형, 표시 항목 순서, 숨김 제외, 테마·hover·focus-visible 및 열린 아이콘 회전과 복원 후 방향 중 새로 구현할 조건의 실패를 확인한다. T012의 기본 아이콘과 여백을 포함해 이미 충족된 조건은 회귀 검증한다. `components/molecules/Accordion/index.tsx`와 `components/molecules/Accordion/index.module.scss`에 나머지 표시 구조·스타일을 구현하고 브라우저 및 전체 unit 테스트 통과 후 리팩터링한다.
- [X] T038 [US5] T030을 완료한 뒤 `components/molecules/Accordion/__tests__/index.print.test.tsx`에 Accordion 소유 접힘과 작성자 숨김의 별도 마크업 계약에 대한 실패 unit 테스트를 추가한다. `components/molecules/Accordion/index.stories.tsx`와 `components/molecules/Accordion/__tests__/print-check.mjs`에는 Storybook을 대상으로 인쇄/PDF에서 Accordion 접힘만 해제하고 작성자 숨김과 아이콘 표시 계약을 유지하는 실제 브라우저 검증을 추가해 실패를 확인한다. AC-030에 따라 화면에서 열린 항목과 닫힌 항목 각각의 기본 아이콘과 교체 아이콘이 출력에서는 펼침 방향인지 확인하고, Accordion 공통 설정 또는 Header 개별 설정의 `icon={false}`가 최종 적용되어 숨겨진 아이콘은 출력에 나타나지 않는지 확인한다. `node components/molecules/Accordion/__tests__/print-check.mjs` 한 명령이 자체 Storybook 서버를 빈 로컬 포트에서 시작하고 준비·자식 프로세스 생존을 확인한 뒤 검증하며, 성공·실패·중단 시 소유한 서버와 브라우저를 종료하도록 한다. `components/molecules/Accordion/index.tsx`와 `components/molecules/Accordion/index.module.scss`에 필요한 구조·인쇄 규칙을 구현하고 브라우저 검증 및 전체 unit 테스트를 통과시킨다. 실제 인쇄와 PDF 출력을 구분해 확인하고 지원하지 않거나 확인할 수 없는 출력은 엔진과 이유를 미검증으로 기록한다.
- [X] T039 [US5] `components/molecules/Accordion/index.stories.tsx`에 9개 조합, 긴 헤더·본문, 이미지·화면 너비 변경 및 reduced motion 예제를 추가하고 각 예제의 최소 쌍 수를 유지한다. 9개 조합 각각에서 포인터·`Enter`·`Space`로 열고 닫는 `play`를 작성해 각 조작의 Panel 표시와 `aria-expanded`를 확인하고 키보드 조작 후 헤더 포커스를 확인한다. 세 엔진 실행과 조합·입력별 결과 기록은 T042에서 수행한다. T033의 전환 구현을 완료한 뒤 실제 운영 manager를 사용하는 반복 조작 `play`를 작성한다. 펼침 전환이 진행 중일 때 다시 활성화해 접고, 접힘 전환이 진행 중일 때 다시 활성화해 펼치는 두 방향에서 각각 두 번째 조작이 전환 완료 전에 발생했음을 확인한다. 각 경우 이전 전환의 완료를 기다리지 않고 Panel의 실제 높이가 반대 방향으로 움직이기 시작하는지를 렌더링 결과에서 확인한다. 진행을 관찰할 수 있는 콘텐츠 높이와 유효한 테스트용 전환 시간을 사용하며 여러 렌더링 기회의 변화를 관찰한다. 취소된 이전 전환의 완료 이벤트가 발생한다고 가정하지 않는다. 각 요청 직후 `aria-expanded`와 Panel 접근성 상태를 확인하고 전환 종료 후와 이전 전환의 늦은 완료 처리가 발생하는 경우에도 마지막 요청에 맞는 Panel 표시와 접근성 상태가 유지되는지 확인한다. 전환 중 조작이나 반대 방향 움직임을 확인할 수 없는 엔진은 통과로 처리하지 않고 이유를 `specs/004-accordion-component/verification.md`에 기록한다. 테스트용 전환 시간은 실제 화면 출력까지의 시간 보장이 아니다. AC-126의 T044 자동 검증에서 실제 이미지 로드와 뷰포트 변경을 제어하고 콘텐츠 크기 변화를 관찰할 수 있도록 해당 예제를 준비한다.
- [X] T040 [US5] `components/molecules/Accordion/index.stories.tsx`에 실제 전환 중 Panel 내부 포커스가 전환 완료 전에 이동하고 그 이동만으로 전환이 중단·변경되지 않는 `play` 검증을 추가한다. 포커스 가림 기준 2.4.11은 평가하지 않는다.

## Phase 8: 통합 및 품질 게이트

- [X] T041 `components/molecules/Accordion/index.stories.tsx`의 모든 예제에서 Accordion별 두 쌍, 각 Group별 두 쌍 및 독립 항목을 표시하는 경우 그룹 밖 두 쌍과 실제 Header–Panel 연결을 확인한다.
- [X] T042 `components/molecules/Accordion/index.stories.tsx`와 `vitest.config.ts`를 사용해 T013의 포인터·`Enter`·`Space` 기본 조작과 그룹·이름·상태·키보드·포커스, T039에서 작성한 9개 조합별 포인터·`Enter`·`Space`의 열기·닫기와 전환 중 반복 조작 양방향의 Storybook `play`를 Chromium·Firefox·WebKit에서 각각 실행한다. 조합별 기본 조작은 엔진·크기·외형·입력별 결과 또는 미검증 사유를 `specs/004-accordion-component/verification.md`에 기록하고 어느 하나라도 실패하거나 미검증이면 SC-003을 통과로 처리하지 않는다. 각 엔진에서 실제 반대 방향 움직임의 결과와 실패 또는 미검증 이유도 기록한다. `node components/molecules/Accordion/__tests__/touch-check.mjs`로 T014의 엔진별·입력별·영역별 좌표 검증도 최종 회귀로 다시 실행하고 결과 또는 미검증 사유를 `specs/004-accordion-component/verification.md`에 기록한다.
- [X] T043 `components/molecules/Accordion/index.stories.tsx`와 `vitest.config.ts`를 사용해 세 엔진 각각에서 9개 조합·320 CSS px 이상·긴 콘텐츠·light/dark·대비·forced colors를 확인하고 재현 불가 조건은 엔진과 이유를 `specs/004-accordion-component/verification.md`에 미검증으로 기록한다.
- [X] T044 `node components/molecules/Accordion/__tests__/print-check.mjs`로 인쇄 및 PDF의 접힌 본문 출력·작성자 숨김과 출력 전후 화면 상태를 확인한다. 화면에서 열린 항목과 닫힌 항목 각각의 기본 아이콘과 교체 아이콘은 펼침 방향으로 출력되고, Accordion 공통 설정 또는 Header 개별 설정의 `icon={false}`가 최종 적용되어 숨겨진 아이콘은 출력되지 않는지 확인한다. 환경·출력·아이콘 설정·화면 상태별 결과 및 미검증 사유를 `specs/004-accordion-component/verification.md`에 기록한다. 수동 확인이 필요한 출력은 검토 가능한 결과물을 남기고, 인쇄 CSS 에뮬레이션이나 PDF 생성 성공만으로 실제 출력 내용을 통과 처리하지 않는다. `components/molecules/Accordion/index.stories.tsx`에서 최종 Panel 높이·세로 잘림 및 내부 스크롤 부재를 확인한다. `node components/molecules/Accordion/__tests__/no-js-check.mjs`를 다시 실행해 T016의 실제 Hexo 빌드 페이지 세 조건을 최종 회귀 검증하고, 조건별 엔진·결과 또는 미검증 사유를 `specs/004-accordion-component/verification.md`에 기록한다. T011 렌더러 테스트, T016의 US1 결과와 최종 회귀 결과는 구분한다.

  T044에서 T039의 긴 제목·긴 본문 및 이미지·화면 너비 변경 예제와 실제 manager를 대상으로 `components/molecules/Accordion/__tests__/layout-check.mjs`를 작성하고 `node components/molecules/Accordion/__tests__/layout-check.mjs`로 실행한다. 스크립트는 빈 로컬 포트에 자체 Storybook 서버를 시작해 준비·자식 프로세스 생존을 확인하고 Playwright의 Chromium·Firefox·WebKit을 각각 실행하며 성공·실패·중단 시 소유한 서버와 브라우저를 종료한다. 각 엔진에서 이미지 로드와 실제 뷰포트 너비 변경을 별도 사례로 재현하고 각 사례를 마지막 요청이 열림인 경우와 닫힘인 경우로 확인한다. 제어 가능한 로컬 이미지 응답의 성공적인 로드와 콘텐츠 크기 변화, 실제 테스트 페이지의 뷰포트 너비 변경과 레이아웃 반영을 확인하며 콘텐츠 컨테이너 크기 변경만으로 뷰포트 변경을 대체하지 않는다. 마지막 전환과 관련 레이아웃 변경이 반영된 뒤 열린 Panel의 필요한 콘텐츠 높이 확보·Accordion으로 인한 세로 잘림 및 내부 스크롤 부재, 닫힌 Panel의 접힘과 두 상태 각각의 헤더 `aria-expanded`를 확인한다. 작성자 책임인 가로 넘침은 허용한다. 엔진·변화 사례·마지막 요청 상태별 결과 또는 미검증 사유를 `specs/004-accordion-component/verification.md`에 기록하며 실패나 미검증이 하나라도 있으면 US5 독립 검증을 통과로 처리하지 않는다. 이 최종 상태 검증은 전환 중 목표 높이를 다루는 AC-105와 구분한다.

- [X] T045 `specs/004-accordion-component/verification.md`에 실제 지원 브라우저 제품과 스크린 리더의 검증 환경·결과를 세 엔진 자동화 결과와 구분해 기록하고, 불가능한 항목은 이유와 함께 미검증으로 남긴다.
- [X] T046 `specs/004-accordion-component/verification.md`에 WCAG 2.1 AA의 적용 가능한 필수 기준과 WCAG 2.2 AA의 적용 가능한 A·AA 기준 각각의 평가 결과·근거 또는 해당 없음·미검증 사유를 기록한다. 사용자 결정에 따라 포커스 가림 2.4.11은 평가하지 않으며 2.2 AA 전체 적합 여부는 미확인으로 표시한다.
- [X] T047 `components/molecules/Accordion/index.stories.tsx`에 두 쌍 이상인 폼 예제를 추가하고 실제 지원 브라우저에서 접힌 Panel의 유효하지 않은 필드가 브라우저 기본 유효성 검사에 참여하며 Accordion이 자동으로 열지 않는지 확인한다. 펼친 본문의 페이지 내 검색과 접힌 본문의 검색 제외·자동 펼침 부재도 브라우저 기본 검색으로 확인하고 `specs/004-accordion-component/verification.md`에 환경·결과를 기록한다. 자동화가 브라우저 UI 검색을 재현하지 못하면 실제 브라우저 제품에서 확인하며 불가능한 경우 이유와 함께 미검증으로 기록한다. 새 결함 수정은 별도 TDD 주기로 진행한다.
- [ ] T048 `components/molecules/Accordion/` 변경 범위에 대해 `npm run lint`, `npm test`, `npm run test:unit:coverage`, `npm run build-storybook`, `./node_modules/.bin/vitest run --project storybook`을 실행하고 unit coverage 80% 이상과 각 명령·세 엔진 결과를 `specs/004-accordion-component/verification.md`에 기록한다. `npm test`는 Storybook 실행으로 간주하지 않는다.
- [X] T049 `specs/004-accordion-component/traceability.md`와 `specs/004-accordion-component/verification.md`를 대조해 AC-001–AC-133의 구현·검증 결과와 미검증 항목을 기록하고 기존 사용자 변경사항을 보존한다. T047의 브라우저 검색·폼 검증 결과도 함께 반영한다. 두 문서의 최종 작성 후 `./node_modules/.bin/prettier --ignore-path .gitignore --check specs/004-accordion-component/traceability.md specs/004-accordion-component/verification.md`를 실행한다. 기본 `.prettierignore`가 `specs/`를 제외하므로 일반 lint를 별도 문서 검사로 간주하지 않는다. 검사 결과 기록 등으로 문서를 수정하면 다시 검사한다.

## 의존성 및 실행 순서

```mermaid
graph LR
  Setup[Phase 1: 준비] --> Foundation[Phase 2: 공통 기반]
  Foundation --> US1[US1: 기본 동작]
  US1 --> US2[US2: 그룹]
  US1 --> US3[US3: 접근성]
  US2 --> US4Pre[T027–T029: US4 선행 작업]
  US4Pre --> T030[T030: 아이콘 설정]
  T030 --> US4Rest[T031–T032: US4 나머지 작업]
  US4Rest --> US4Done[US4: 완료]
  US3 --> US5Other[US5: T033 및 다른 관련 작업]
  US3 --> T034[T034: 표시 props]
  T030 --> T034
  T034 --> T038[T038: 인쇄]
  T030 --> T038
  US5Other --> US5Impl[US5: 구현 완료]
  T038 --> US5Impl
  US4Done --> Integration[Phase 8: 통합 및 품질 게이트 시작]
  US5Impl --> Integration
  Integration --> Checks[Phase 8: T042 및 해당 표시 환경 검증 통과]
  Checks --> US5Verification[US5: 독립 검증 완료]
```

위 관계는 선행 의존성이다. 공유 파일과 테스트 상태 때문에 실제 작업은 아래 순서와 병렬 실행 조건을 따른다.

- Phase 1 → Phase 2 → US1을 먼저 완료한다. US1은 단일 또는 독립 항목의 SSR·토글을 검증하는 MVP이며, Storybook 예제는 두 쌍 이상이다. T013 직후 T014, T015 직후 T016을 실행하고 전체 독립 검증을 통과한 뒤 US2로 진행한다. 식별자 번호가 실행 순서를 대체하지 않는다.
- US2와 US3은 US1의 마크업·manager에 의존한다. US4는 US1·US2 완료 후 시작할 수 있으며 US3 완료를 기다리지 않는다. US5는 US1·US3의 상태·접근성 계약 위에 전환과 외형을 추가한다. US4의 T027 → T028 → T029 → T030 순서를 지키고 T030을 완료한 뒤 T034와 T038을 진행한다. US4 전체 완료는 US5 시작의 선행 조건이 아니다. 예를 들어 US1·US3과 공통 기반을 완료한 뒤에는 T030 전에도 T033을 진행할 수 있다.
- 같은 `index.tsx`, `accordion.ui.ts`, `index.stories.tsx`를 수정하거나 동시에 실패 테스트를 활성화하는 작업은 병렬로 실행하지 않는다. 각 TDD 작업을 전체 unit 테스트 통과까지 마친 뒤 다음 작업을 시작한다. 각 사용자 시나리오의 독립 검증은 앞 단계의 공통 기반을 포함한 fixture로 수행한다.
- 안정된 상태의 bfcache 복원은 T018에서 다루고, T033에서 전환을 구현한 뒤 T035에서 전환 도중 복원을 다룬다. T012는 US1 검증에 필요한 기본 아이콘과 여백을 준비하고, T034는 표시 마크업·props를 확장하며, T037–T038은 나머지 실제 화면 스타일과 인쇄를 다룬다.
- T033의 전환 구현 후 T039에서 반복 조작 `play`를 작성하고, T042에서 같은 시나리오를 세 엔진에서 실행한다. Phase 8은 US1–US4 완료, US5 구현 작업 T033–T040 완료 및 세 엔진 설정 완료 후 실행한다. US5 독립 검증 완료는 Phase 8의 선행 조건이 아니며 T042 및 해당하는 다른 표시 환경 검증의 결과를 포함해 판정한다. 브라우저 엔진 결과와 실제 브라우저 제품·스크린 리더 결과를 별도로 기록하고 T047의 검색·폼 결과를 T049에 반영한다.

## 병렬 실행 예시

- **공통 준비**: T001과 T002는 서로 다른 파일·경로를 다루므로 병렬로 수행할 수 있다. T003–T006은 manager와 테스트 상태를 공유하므로 순서대로 완료한다.
- **US1**: T007–T013으로 공유 컴포넌트·manager의 기본 기능과 예제를 완성하고 T014로 세 엔진의 좌표 검증을 수행한다. T015 다음 T016에서 실제 빌드의 세 조건을 검증한다. US1 전체 독립 검증 완료 후 정적 렌더와 토글 회귀 검증은 코드 변경이 없는 별도 실행 환경에서 병렬로 확인할 수 있다.
- **US2**: T017–T021는 공유 그룹 상태를 순서대로 완성한다. US2 완료 후 그룹 회귀와 안정 상태 복원 회귀 검증은 별도 실행 환경에서 병렬로 확인할 수 있다.
- **US3**: T022–T026는 키보드·포커스 계약을 순서대로 완성한다. US3 완료 후 키보드와 정적 접근성 회귀 검증은 별도 실행 환경에서 병렬로 확인할 수 있다.
- **US4**: T027 → T028 → T029 → T030 → T031 순서로 진행한다. 각 작업에서 해당 실패 테스트와 최소 구현을 한 주기로 완료하고 전체 테스트를 통과시킨 뒤 다음 작업으로 이동한다. US4 완료 후 helper와 구조 렌더 회귀 검증은 별도 실행 환경에서 병렬로 확인할 수 있다.
- **US5**: T033–T040은 전환·표시·인쇄 의존 순서를 지킨다. T034·T038은 T030 완료 후 진행하며, 다른 선행 조건을 충족한 T033은 T030 전에도 진행할 수 있다. 공유 파일과 테스트 상태에 대한 비병렬 규칙은 그대로 적용한다. 해당 구현 작업 완료 후 전환 unit 회귀와 이미 구현된 표시 브라우저 회귀 검증은 별도 실행 환경에서 병렬로 확인할 수 있다. US5 독립 검증 완료는 Phase 8의 해당 검증 결과까지 확인한 뒤 판정한다.

## 구현 전략

1. Phase 1–2에서 브라우저 검증 환경과 manager의 소유권·정리 기반을 마련한다.
2. US1에서 정적 초기 상태·입력별 기본 토글, T014의 세 엔진 좌표 검증과 실제 Hexo 빌드 페이지의 세 조건을 독립적으로 검증한다. T016까지 통과한 뒤 US2로 진행한다.
3. US2에서 그룹을 완성한 뒤 US3 완료를 기다리지 않고 US4의 구조 검증을 시작할 수 있다. US3에서 접근성을 완성한 뒤 US5의 해당 선행 조건을 충족한 표시·전환 작업을 진행한다. 작업 간 구체적인 선행 관계와 비병렬 제약은 위 기준을 따른다.
4. Phase 8에서 명세의 품질 게이트와 엔진별·실제 환경별 결과를 기록한다. 포커스 가림 2.4.11은 평가하지 않으며 WCAG 2.2 AA 전체 적합 여부는 미확인으로 남긴다.
