# Asset-Processing Requirements Checklist: Prepair JavaScript Minification

**Purpose**: Hexo target-only JavaScript asset processing 요구사항의 완전성, 명확성, 일관성 및 측정 가능성을 검토합니다.
**Created**: 2026-09-27
**Feature**: [spec.md](../spec.md), [plan.md](../plan.md), [asset-processing contract](../contracts/prepair-asset-processing.md)

## Requirement Completeness

- [x] CHK001 - 작성 source, renderer input, 공개 결과 자산의 경로 관계가 하나의 권위 있는 용어와 정확한 path로 정의되어 있는가? [Completeness, Spec §FR-001–004, Contract §Target Selection]
- [x] CHK002 - 대상 선택이 정규화된 absolute path exact match여야 한다는 요구와 basename·substring 배제 조건이 모두 문서화되어 있는가? [Completeness, Spec §FR-002, Edge Cases, Contract §Target Selection]
- [x] CHK003 - preflight와 post-render 처리의 책임·입력·실패 결과가 구분되어 정의되어 있는가? [Completeness, Spec §FR-006–008, Contract §Lifecycle Interface]
- [x] CHK004 - user-authored source의 runtime behavior와 script injection이 명시적으로 feature 범위 밖으로 정의되어 있는가? [Completeness, Spec §Scope Boundaries, Contract §Explicit Non-Ownership]

## Requirement Clarity

- [x] CHK005 - “모든 명명된 함수”가 declaration, named expression, nested function을 포함하는지 명확히 정의되어 있는가? [Clarity, Spec §Clarifications, Edge Cases, §FR-003]
- [x] CHK006 - 최상위 이름 보존과 지역 식별자 맹글링의 경계가 어떤 scope 기준으로 판단되는지 명확히 정의되어 있는가? [Clarity, Spec §Clarifications, §FR-003, Assumptions]
- [x] CHK007 - classic browser script 정책이 static `import`/`export` declaration과 dynamic `import()` expression을 각각 어떻게 다루는지 명확히 정의되어 있는가? [Ambiguity, Spec §FR-009, Research §Decision 4]
- [x] CHK008 - “처리 가능 여부” 및 “원인”이라는 진단 요구가 최소한의 path·stage·reason 정보를 요구하도록 충분히 구체화되어 있는가? [Clarity, Spec §FR-006, SC-005, Data Model §Generation Diagnostic]

## Requirement Consistency

- [x] CHK009 - `after_render:js` 사용 요구와 lossless `js → js` renderer 필요성이 서로 모순 없이 같은 lifecycle로 설명되어 있는가? [Consistency, Spec §FR-001, Explicit Integration Constraints, Plan §Research Decisions]
- [x] CHK010 - non-target asset 불변성 요구가 renderer lifecycle 진입 후에도 feature filter가 exact input text를 반환한다는 contract와 일치하는가? [Consistency, Spec §FR-005, SC-003, Contract §Lifecycle Interface]
- [x] CHK011 - named function 제거 금지 요구가 Terser의 `unused` 처리 제약과 research decision에 일관되게 반영되어 있는가? [Consistency, Spec §FR-003, Assumptions, Research §Decision 5]
- [x] CHK012 - empty source 성공 요구와 source missing failure 요구가 source existence와 content emptiness를 별개의 상태로 명확히 구분하는가? [Consistency, Spec §FR-006–007, Edge Cases, Contract §Error Contract]

## Acceptance Criteria Quality

- [x] CHK013 - 단일 공개 결과 자산 요구가 공개 path와 중복 산출물 금지 조건으로 객관적으로 판정 가능하게 정의되어 있는가? [Measurability, Spec §FR-004, SC-001]
- [x] CHK014 - 함수·최상위 이름 보존 및 지역 identifier 단축 요구가 각각 독립적으로 판정 가능한 기준을 갖는가? [Measurability, Spec §FR-003, SC-002, SC-006]
- [x] CHK015 - 1KB 이상 fixture의 byte-size 감소 기준이 어떤 입력 특성에서 적용되는지 충분히 명시되어 있는가? [Clarity, Spec §SC-004]
- [x] CHK016 - 현재 generation failure와 이전 public output 삭제 여부를 구분하는 success/failure 기준이 정의되어 있는가? [Measurability, Spec §FR-008, SC-005, Data Model §State Transitions]

## Scenario and Edge-Case Coverage

- [x] CHK017 - valid target, exact-name non-target, `/js/ui.js`, path separator variation을 포괄하는 target-selection scenario 요구가 완전한가? [Coverage, Spec §User Story 2, Edge Cases]
- [x] CHK018 - missing source, invalid syntax, unsupported static module declaration, transform failure의 exception requirements가 각각 정의되어 있는가? [Coverage, Spec §User Story 3, §FR-006, FR-009]
- [x] CHK019 - empty input의 output 및 diagnostic expectations가 failure scenarios와 모순 없이 정의되어 있는가? [Coverage, Spec §FR-007, Edge Cases, Contract §Transform Output Contract]
- [x] CHK020 - stale output이 존재하는 failure case에서 의도적으로 보장하지 않는 cleanup 또는 rollback behavior가 명시되어 있는가? [Edge Cases, Spec §FR-008, Data Model §State Transitions]

## Dependencies and Assumptions

- [x] CHK021 - Hexo host가 theme scripts를 load한다는 assumption과 source asset을 theme maintainer가 제공한다는 책임 경계가 문서화되어 있는가? [Assumption, Spec §Assumptions, Quickstart §Prerequisites]
- [x] CHK022 - 기존 Terser와 Node built-ins만 사용한다는 dependency boundary가 source policy 및 no-new-dependency constraint와 일치하는가? [Dependency, Plan §Technical Context, Constitution Check]
- [x] CHK023 - UI bundle ownership, settings behavior, HTML injection을 배제하는 boundaries가 plan과 build-time contract에서 동일하게 유지되는가? [Consistency, Spec §Scope Boundaries, Plan §Summary, Contract §Explicit Non-Ownership]

## Ambiguities and Conflicts

- [x] CHK024 - 명세의 `import` 금지 표현과 research의 static declaration 해석 사이에 source author가 오해할 여지가 없는가? [Conflict, Spec §FR-009, Research §Decision 4]
- [x] CHK025 - “원본과 동등한 브라우저 동작”이 source author가 소유하는 runtime behavior와 build pipeline이 보장하는 변환 보존 범위를 구분하는가? [Ambiguity, Spec §User Story 1, §FR-004, Contract §Explicit Non-Ownership]
- [x] CHK026 - 이 feature가 항상 source file을 요구하는지, 또는 optional feature enablement가 필요한지에 대한 요구가 명시적으로 결정되어 있는가? [Assumption, Spec §FR-006, Assumptions]

## Realm Isolation and Diagnostic Taxonomy Follow-up

- [x] CHK027 - source realm과 output realm이 동일한 fixture initial state와 mock으로 구성되지만 global state와 execution history를 절대 공유하지 않는다고 명확히 정의되어 있는가? [Clarity, Spec §Clarifications, §FR-004, Assumptions]
- [x] CHK028 - 동등성 acceptance criteria가 정상 완료 fixture와 deterministic-throwing valid fixture를 모두 요구하며, 후자를 build-time validation failure와 구분하는가? [Coverage, Spec §User Story 1, §FR-004, User Story 3]
- [x] CHK029 - fixture observation의 비교 대상(global result, ordered call log, completion result 또는 exception name/message)이 spec·plan·tasks·contract에서 같은 용어와 범위로 정의되어 있는가? [Consistency, Spec §FR-004, Plan §Technical Context, Tasks §T001, Contract §Transform Output Contract]
- [x] CHK030 - active `js → js` renderer가 없거나 `.js` output을 제공하지 않는 host가 FR-006의 “처리 불가” failure class로 명시되어 있는가? [Gap, Spec §FR-006, Plan §Verified Hexo Lifecycle, Tasks §T001 and T009]
- [x] CHK031 - generation diagnostic의 reason taxonomy가 `renderer-unavailable`을 포함해 contract의 incompatible-host diagnostic과 일치하도록 정의되어 있는가? [Consistency, Data Model §Generation Diagnostic, Contract §Error Contract]

## Notes

- 이 파일은 구현 또는 QA test plan이 아니라, 명세·계획·contract에 쓰인 요구사항의 품질을 검토하는 checklist입니다.
- 발견 사항은 해당 CHK ID 옆에 기록하고, requirement 변경이 필요하면 spec/plan/contract의 source section을 갱신합니다.

## Replan Recheck — 2026-09-28

기존 질문과 체크 상태는 당시의 검토 이력으로 보존합니다. 아래는 현재 `spec.md`, `plan.md`, `research.md`, `data-model.md`, contract, quickstart 및 tasks와 대조한 최신 판정입니다.

### Satisfied

- **CHK001–008, CHK010, CHK012–029, CHK031**: 현재 문서는 authoritative source path와 public route, normalized absolute-path selection, preflight/after-render responsibility, source ownership, classic-script policy, diagnostics, empty/missing 분리, observation realm, no-stale-success 및 reason taxonomy를 충분히 정의합니다. CHK018의 exception coverage에는 원래 열거보다 넓게 dynamic `import()`도 포함됩니다.

### Superseded wording

- **CHK009**: feature-owned lossless renderer라는 전제는 더 이상 현재 기준이 아닙니다. 비어 있지 않은 input은 Hexo core의 active `js → js` capability를 사용하고, 빈 input은 renderer 없이 static empty-copy가 가능합니다. 현재 lifecycle은 Plan “Verified Hexo Lifecycle”과 Research Decisions 1–3이 권위입니다.
- **CHK030**: `renderer-unavailable` failure는 **비어 있지 않은** target에만 적용됩니다. 빈 target은 FR-007과 SC-008에 따라 renderer 유무와 무관하게 성공하므로, 이 과거 질문의 무조건적 표현은 현재 정책으로 대체되었습니다.

### Resolved by task regeneration

- **CHK011**: regenerated Tasks T004 now requires `compress: false`, matching the plan, Research Decision 4, and transformation contract. The historical question retains its original Decision 5 reference; the current Terser decision is Decision 4.
