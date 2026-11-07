# Feature Specification: Prepair JavaScript Minification

**Feature Branch**: `[003-prepair-js-minification]`  
**Created**: 2026-09-27  
**Status**: Draft  
**Constitution**: CarpeDiem Constitution v1.1.0  
**Input**: User description: "Hexo theme에서 `source/js/prepair.js`를 작성하고, JavaScript 렌더링 후 해당 파일만 압축 및 맹글링하되 함수명은 보존한다."

## Clarifications

### Session 2026-09-27

- Q: 명명된 함수 보존 범위를 어느 것으로 명시할까요? → A: 모든 명명된 함수의 이름을 보존하고 제거하지 않습니다.
- Q: 대상 파일이 받아들일 JavaScript 형식은 무엇인가요? → A: 고전 browser script만 허용하며, static `import`/`export` declaration과 dynamic `import()` expression은 처리 불가로 진단합니다.
- Q: 최상위 식별자도 맹글링할까요? → A: 최상위 변수와 함수 이름은 보존하고, 지역 식별자만 맹글링합니다.
- Q: 원본과 결과물의 동등한 browser 동작은 어떻게 판정하나요? → A: 동일한 fixture initial state와 mock을 제공한 서로 분리된 두 isolated script execution realm에서 원본과 결과물을 각각 실행해 fixture-owned global result, ordered call log, normal completion 또는 exception name/message가 일치하는지 비교합니다. 두 실행은 global state나 execution history를 공유하지 않습니다.

### Session 2026-09-28

- Q: `before_generate` 이후 source asset이 변경되면 현재 generation은 무엇을 보장하나요? → A: 한 generation 안의 source 변경은 이 기능의 처리 보장 범위 밖이며, 다음 generation에서 다시 검증하고 처리합니다.
- Q: property name도 mangling 대상인가요? → A: 모든 property name을 보존하고, local identifier만 mangling합니다.
- Q: 어떤 Hexo host를 지원하나요? → A: active `.js → .js` renderer와 `after_render:js` lifecycle을 제공하는 Hexo host를 지원합니다.
- Q: 빈 source와 renderer 부재가 함께 있으면 현재 generation은 무엇을 보장하나요? → A: 빈 source는 renderer capability와 관계없이 빈 결과물을 제공하며 generation은 성공합니다.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 대상 스크립트 최적화 (Priority: P1)

테마 관리자는 `source/js/prepair.js`에 브라우저용 스크립트를 작성한 뒤 사이트를 생성하여, 배포용 파일이 더 작은 형태로 제공되면서도 명명된 함수의 이름을 유지하기를 원합니다.

**Why this priority**: 단일 초기화 스크립트를 안전하게 최적화하는 것이 이 기능의 핵심 가치입니다.

**Independent Test**: 정상 완료 fixture와 의도적으로 deterministic exception을 던지는 유효한 target fixture 각각의 원본과 결과물을 동일한 fixture initial state와 mock을 제공한 서로 분리된 두 isolated script execution realm에서 실행한 뒤 fixture-owned global result, ordered call log, completion 결과 또는 exception name/message가 일치하고, 결과 파일이 함수 이름을 보존하는지 확인할 수 있습니다.

**Acceptance Scenarios**:

1. **Given** 유효한 `source/js/prepair.js`가 존재하고 명명된 함수를 포함한 상태에서, **When** 테마 관리자가 사이트 생성을 실행하면, **Then** 공개 결과물의 동일한 JavaScript 경로에는 압축된 단일 파일이 제공됩니다.
2. **Given** 대상 파일에 명명된 함수가 있는 상태에서, **When** 생성이 완료되면, **Then** 결과 파일에서 보존된 각 명명된 함수는 원래 이름으로 식별됩니다.
3. **Given** 정상 완료 대상 fixture가 fixture-owned global result와 ordered call log를 기록하는 상태에서, **When** 원본과 결과 파일을 동일한 fixture initial state와 mock을 제공한 서로 분리된 두 isolated script execution realm에서 각각 실행하면, **Then** 두 실행은 global state나 execution history를 공유하지 않고 global result·call log·normal completion이 일치합니다.
4. **Given** 의도적으로 deterministic exception을 던지는 유효한 대상 fixture가 throw 이전의 ordered call log를 기록하는 상태에서, **When** 원본과 결과 파일을 서로 분리된 두 isolated script execution realm에서 각각 실행하면, **Then** 두 실행의 throw 이전 call log와 exception name/message가 일치합니다.
5. **Given** 대상 파일에 최상위 변수와 맹글링 가능한 지역 식별자가 함께 있는 상태에서, **When** 생성이 완료되면, **Then** 최상위 변수 이름은 유지되고 지역 식별자는 최적화 대상이 됩니다.

---

### User Story 2 - 비대상 JavaScript 보호 (Priority: P2)

테마 관리자는 이 최적화가 `prepair.js`만 대상으로 하며, 다른 JavaScript 자산의 내용이나 공개 경로를 바꾸지 않기를 원합니다.

**Why this priority**: 선택 범위를 엄격히 지켜 기존 테마 기능과 별도 번들 처리에 회귀를 만들지 않아야 합니다.

**Independent Test**: `prepair.js`와 하나 이상의 다른 JavaScript 자산을 함께 생성하고, 다른 자산이 생성 전후 내용과 공개 경로에서 변경되지 않았는지 비교할 수 있습니다.

**Acceptance Scenarios**:

1. **Given** `prepair.js` 외에 JavaScript 자산이 존재하는 상태에서, **When** 사이트 생성이 완료되면, **Then** 비대상 자산은 이 기능으로 인해 수정되거나 이름이 바뀌지 않습니다.
2. **Given** 별도 UI 번들이 존재하는 상태에서, **When** 사이트 생성이 완료되면, **Then** 그 번들은 `prepair.js` 처리 범위에 포함되지 않습니다.

---

### User Story 3 - 생성 실패 진단 (Priority: P3)

테마 관리자는 대상 파일이 없거나 올바르지 않을 때, 오래된 결과물을 성공한 생성물로 오인하지 않고 문제의 원인을 즉시 확인하기를 원합니다.

**Why this priority**: 배포 직전에 잘못된 스크립트가 조용히 남는 일을 방지합니다.

**Independent Test**: 대상 파일을 누락하거나 구문 오류를 포함하게 한 뒤 생성하여, 생성이 실패하고 진단에 대상 경로와 오류 원인이 표시되는지 확인할 수 있습니다.

**Acceptance Scenarios**:

1. **Given** `source/js/prepair.js`가 없는 상태에서, **When** 사이트 생성을 실행하면, **Then** 생성은 실패하고 진단에는 누락된 대상 경로가 포함됩니다.
2. **Given** 대상 파일에 구문 오류가 있는 상태에서, **When** 사이트 생성을 실행하면, **Then** 생성은 실패하고 진단에는 대상 경로와 변환 실패 원인이 포함됩니다.
3. **Given** 직전 생성에서 결과 파일이 만들어진 상태에서, **When** 다음 생성에서 대상 파일의 검증이 실패하면, **Then** 이전 결과물을 현재 생성의 성공 결과로 보고하지 않습니다.
4. **Given** 대상 파일이 static `import`/`export` declaration 또는 dynamic `import()` expression을 포함한 상태에서, **When** 사이트 생성을 실행하면, **Then** 생성은 실패하고 진단에는 대상 경로와 지원하지 않는 형식의 원인이 포함됩니다.

### Edge Cases

- 대상 파일이 비어 있으면 renderer capability와 관계없이 생성은 성공하며, 같은 공개 경로에 빈 결과 파일을 제공합니다.
- 대상 파일에 중첩 함수 또는 함수 표현식이 있어도, 보존 대상인 함수 이름은 바뀌지 않습니다.
- 비대상 JavaScript 파일의 이름이 대상 파일명 일부를 포함해도 대상이 되지 않습니다.
- 대상 파일의 경로 표기 방식이 운영 체제별로 달라도, 실제 `source/js/prepair.js` 하나만 선택됩니다.
- 대상 파일에 dynamic `import()` expression이 있으면, 고전 browser script 정책 위반으로 생성은 실패합니다.
- target fixture가 exception을 기록하면, 원본과 결과물은 동일한 exception name과 message를 기록해야 합니다.
- `before_generate` 이후 대상 source asset이 변경되면 해당 generation의 처리 결과는 보장하지 않으며, 다음 generation에서 다시 검증하고 처리합니다.
- 대상 파일의 property name은 맹글링하지 않습니다.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: 시스템은 비어 있지 않은 테마 관리자의 `source/js/prepair.js`를 JavaScript 렌더 결과로 전달하고, 사이트 생성 중 해당 렌더링 완료 후 처리해야 합니다. 빈 대상 파일은 FR-007의 no-op 규칙을 따릅니다.
- **FR-002**: 시스템은 공개 결과물에서 `source/js/prepair.js`에 대응하는 파일 하나만 최적화 대상으로 선택해야 합니다.
- **FR-003**: 시스템은 대상 파일의 전달 크기를 줄이고 맹글링 가능한 지역 식별자만 맹글링해야 하며, 최상위 변수·모든 명명된 함수·모든 property name은 변경하거나 제거해서는 안 됩니다.
- **FR-004**: 시스템은 유효한 대상 파일을 처리하거나 FR-007의 no-op 규칙을 적용한 뒤 원래의 공개 경로에 결과 하나를 제공해야 합니다. 동등성은 정상 완료 fixture와 의도적으로 deterministic exception을 던지는 유효한 fixture 각각의 원본과 결과물을 동일한 fixture initial state와 mock을 제공한 서로 분리된 두 isolated script execution realm에서 실행해 fixture-owned global result, ordered call log, completion 결과 또는 exception name/message가 일치하는 것으로 판정하며, 두 실행은 global state나 execution history를 공유해서는 안 됩니다.
- **FR-005**: 시스템은 이 기능으로 인해 다른 JavaScript 자산의 내용, 이름 또는 공개 경로를 변경해서는 안 됩니다.
- **FR-006**: 시스템은 생성 시작 시 대상 파일의 존재와 비어 있지 않은 대상 파일의 active `.js → .js` renderer 및 `after_render:js` lifecycle capability를 포함한 처리 가능 여부를 확인해야 하며, 누락 또는 비어 있지 않은 대상 파일의 renderer-unavailable을 포함한 처리 불가 상태이면 대상 경로와 원인이 포함된 진단으로 현재 생성을 실패시켜야 합니다.
- **FR-007**: 시스템은 빈 대상 파일을 renderer capability와 관계없이 유효한 no-op 입력으로 처리하고, 같은 공개 경로에 빈 결과 파일을 제공해야 합니다.
- **FR-008**: 시스템은 처리 실패 후 이전 생성의 대상 파일을 현재 생성의 성공 결과로 사용하거나 보고해서는 안 됩니다.
- **FR-009**: 시스템은 static `import`/`export` declaration 및 dynamic `import()` expression을 포함하지 않는 고전 browser script만 유효한 대상 파일로 처리해야 하며, 해당 import module syntax를 포함한 대상 파일은 경로와 원인이 포함된 진단으로 현재 생성을 실패시켜야 합니다.

### Explicit Integration Constraints

- 비어 있지 않은 대상 파일의 처리는 Hexo의 `after_render:js` 단계에서 수행해야 합니다.
- 대상 파일의 압축과 맹글링에는 Terser를 사용해야 하며, 함수 이름은 보존해야 합니다.

### Scope Boundaries

- 이 기능은 `prepair.js`의 자산 처리만 포함하며, 사용자 선호 설정 복원, 저장소, 설정 UI 또는 그 동작은 포함하지 않습니다.
- 이 기능은 기존 UI 번들의 소유권이나 처리 방식을 변경하지 않습니다.
- 이 기능은 HTML에 스크립트 태그를 추가하거나 배치하는 동작을 포함하지 않습니다.

### Key Entities *(include if feature involves data)*

- **작성 대상 자산**: 테마 관리자가 직접 관리하는 `source/js/prepair.js` 파일입니다.
- **공개 결과 자산**: 작성 대상 자산을 처리하여 동일한 공개 경로에 제공하는 단일 JavaScript 파일입니다.
- **생성 진단**: 대상 자산 검증 또는 처리 실패 시 경로와 원인을 전달하는 결과입니다.
- **Fixture observation**: 동등성 test가 소유하는 global result, ordered call log, completion 또는 exception record입니다.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 정상 완료 fixture와 의도적으로 deterministic exception을 던지는 유효한 대상 fixture 검증 시나리오 100%에서, 동일한 공개 경로에 실행 가능한 결과 파일 하나가 생성되고 source/result의 fixture observation이 일치합니다.
- **SC-002**: 명명된 함수가 포함된 검증 시나리오 100%에서, 결과 파일의 각 보존 대상 함수 이름이 원본과 일치합니다.
- **SC-003**: 대상 파일과 비대상 JavaScript 자산을 함께 포함한 검증 시나리오 100%에서, 비대상 자산의 바이트 내용과 공개 경로가 변경되지 않습니다.
- **SC-004**: 식별자 맹글링이 가능한 1KB 이상 대표 대상 파일에서, 결과 파일의 바이트 크기가 원본보다 작습니다.
- **SC-005**: 누락 또는 비어 있지 않은 처리 불가 대상 파일을 포함한 검증 시나리오 100%에서, 현재 생성은 성공으로 끝나지 않으며 하나의 진단에 대상 경로와 실패 원인이 함께 표시됩니다.
- **SC-006**: 최상위 변수와 지역 식별자를 함께 포함한 검증 시나리오 100%에서, 최상위 변수 이름은 원본과 일치하고 맹글링 가능한 지역 식별자는 결과 파일에서 단축됩니다.
- **SC-007**: property name을 포함한 검증 시나리오 100%에서, 결과 파일의 각 property name은 원본과 일치합니다.
- **SC-008**: renderer capability 유무를 각각 포함한 빈 대상 파일 검증 시나리오 100%에서, 현재 generation은 성공으로 끝나고 같은 공개 경로에 빈 결과 파일 하나를 제공합니다.

## Assumptions

- 테마 관리자가 사이트 생성 전에 `source/js/prepair.js`를 직접 작성하고 관리합니다.
- 대상 파일은 static `import`/`export` declaration과 dynamic `import()` expression을 사용하지 않는 고전 browser script입니다.
- 표준 테마 생성 경로에서 제공되는 JavaScript 자산만 이 기능의 대상으로 하며, 별도 수동 배포물은 범위 밖입니다.
- 비어 있지 않은 대상 파일을 처리하는 지원 Hexo host는 active `.js → .js` renderer와 `after_render:js` lifecycle capability를 제공해야 합니다. Hexo 8.1.1은 이 capability를 제공하는 검증 기준점이지만, 지원 version을 고정하지 않습니다.
- 함수 이름 보존은 모든 명명된 함수의 식별 이름을 원본과 같게 유지하고, 해당 함수를 제거하지 않는다는 의미입니다.
- 최상위 변수 이름은 외부 전역 참조와의 호환성을 위해 원본과 같게 유지하며, 맹글링은 지역 식별자에만 적용합니다.
- 대상 파일 외 JavaScript 자산은 기존 처리 계약을 유지합니다.
- fixture observation 밖의 DOM, network, timer 또는 외부 browser API 동작은 theme maintainer가 소유하며, 이 build-time 동등성 test의 판정 대상이 아닙니다.
- fixture observation 비교의 source realm과 output realm은 동일한 initial fixture state와 mock으로 구성하지만, global state와 execution history를 공유하지 않습니다.
- 한 Hexo generation 동안 `source/js/prepair.js`가 변경되지 않는다고 가정합니다. generation 중 변경은 다음 generation에서 다시 검증하고 처리합니다.
