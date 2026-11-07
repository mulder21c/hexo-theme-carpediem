# Hexo Lifecycle Replan Checklist: Prepair JavaScript Minification

**Purpose**: Validate requirement quality after replacing the custom-renderer premise with Hexo core `js → js` lifecycle reliance.
**Created**: 2026-09-27
**Feature**: [spec.md](../spec.md), [plan.md](../plan.md), [research.md](../research.md), [tasks.md](../tasks.md)
**Audience**: Feature reviewer
**Depth**: Standard

## Requirement Completeness

- [x] CHK001 - Does the specification explicitly define whether “처리 가능 여부” includes availability of a compatible `js → js` renderer, rather than leaving that new preflight condition only in planning artifacts? [Completeness, Spec §FR-006, Plan §Verified Hexo Lifecycle]
- [x] CHK002 - Are the active Hexo 8.1.1 lifecycle assumption, the supported-host boundary, and the expected response to an upstream lifecycle change documented as one coherent dependency requirement? [Dependency, Plan §Technical Context, Research §Decision 1]
- [x] CHK003 - Is the exact public path relationship between `source/js/prepair.js` and `/js/prepair.js` defined consistently as a requirement rather than inferred from separate plan and contract statements? [Completeness, Spec §FR-002–004, Contract §Transform Output Contract]
- [x] CHK004 - Are the no-custom-renderer, no-injection, and separate `/js/ui.js` ownership boundaries all stated in a form that prevents an alternative delivery mechanism from appearing in scope? [Completeness, Spec §Scope Boundaries, Plan §Project Structure]

## Requirement Clarity

- [x] CHK005 - Is a “compatible `js → js` renderer” defined with clear input/output criteria, so a host with a JavaScript renderer that emits another extension is unambiguously accepted or rejected? [Clarity, Plan §Verified Hexo Lifecycle, Tasks §User Story 3]
- [x] CHK006 - Are missing source, unavailable renderer capability, invalid classic syntax, and Terser processability described as distinct diagnostic classes with unambiguous path-and-reason expectations? [Clarity, Spec §FR-006–009, Contract §Error Contract]
- [x] CHK007 - Is the order of validation requirements clear when an empty source asset and unavailable renderer capability occur together? [Edge Case, Spec §FR-006–007, Plan §Verified Hexo Lifecycle]
- [x] CHK008 - Is the meaning of “rendering 완료 후 처리” constrained to the `after_render:js` result without implying that this feature owns source discovery, static routing, or script-tag delivery? [Clarity, Spec §FR-001, Explicit Integration Constraints, Plan §Verified Hexo Lifecycle]

## Requirement Consistency

- [x] CHK009 - Do plan, research, contract, quickstart, and tasks consistently state that Hexo core—not a feature-owned renderer—provides the `js → js` pass-through stage? [Consistency, Plan §Verified Hexo Lifecycle, Research §Decision 1, Contract §Lifecycle Interface, Tasks §Verified lifecycle premise]
- [x] CHK010 - Are the updated lifecycle requirements consistent with the existing checklist artifacts, or are superseded custom-renderer assumptions clearly marked as historical rather than current review criteria? [Consistency, Checklists §Asset-Processing Requirements CHK009, §Delivery Readiness CHK003, CHK008, CHK013–014]
- [x] CHK011 - Does the new incompatible-host failure requirement remain consistent with FR-006’s “처리 불가” wording and SC-005’s measurable current-generation failure outcome? [Consistency, Spec §FR-006, §SC-005, Plan §After Phase 1 design]
- [x] CHK012 - Are the target-only transform and non-target byte-preservation requirements unchanged by the lifecycle correction, including the `/js/ui.js` exclusion? [Consistency, Spec §FR-002, FR-005, SC-003, Contract §Target Selection]

## Acceptance Criteria Quality

- [x] CHK013 - Can a reviewer objectively determine from the requirements whether an incompatible host must fail before it can publish an unoptimized target asset? [Measurability, Spec §FR-006, FR-008, Plan §Verified Hexo Lifecycle]
- [x] CHK014 - Do the success criteria distinguish a successful current generation from the mere continued presence of an older public file after a failed generation? [Measurability, Spec §SC-001, SC-005, Data Model §State Transitions]
- [x] CHK015 - Are preservation requirements for named functions, top-level bindings, local identifiers, and property names sufficiently separated that each has an objectively distinct acceptance condition? [Measurability, Spec §FR-003, SC-002, SC-006, Research §Decision 5]

## Scenario and Edge-Case Coverage

- [x] CHK016 - Are requirements defined for an otherwise valid target in a host that lacks the core `js → js` capability, without redefining that host as a successful static-copy case? [Coverage, Plan §Verified Hexo Lifecycle, Tasks §User Story 3]
- [x] CHK017 - Is the expected requirement outcome defined when the source asset changes between preflight and the later post-render transformation stage? [Gap, Spec §FR-006–008, Contract §Lifecycle Interface]
- [x] CHK018 - Does the classic-script policy clearly distinguish static `import`/`export` declarations from dynamic `import()` expressions after the lifecycle plan change? [Ambiguity, Spec §FR-009, Research §Decision 4]

## Notes

- 이 checklist는 구현이나 executable test plan을 검토하지 않습니다. 변경된 lifecycle premise가 requirements와 모든 planning artifact에서 완전하고 모순 없이 표현되는지만 검토합니다.
- 발견 사항은 해당 CHK ID 옆에 기록하고, requirement 변경이 필요하면 spec·plan·research·contract·tasks의 source section을 함께 갱신합니다.

## Replan Recheck — 2026-09-28

기존 질문은 custom-renderer 전제를 교정하던 시점의 이력으로 보존합니다. 최신 artifact 기준으로 **CHK001–009, CHK011–012, CHK014–015, CHK017–018은 satisfied**입니다. 특히 non-empty capability gate, empty-noop 우선순위, core-owned routing/renderer/filter 경계, exact path selection, diagnostic taxonomy, stale-success 금지, source-change 범위, static/dynamic import 정책이 명확합니다.

### This review resolves the cross-check

- **CHK010**: 이 파일의 recheck section과 asset-processing/delivery-readiness의 recheck section이 이전 renderer 가정을 historical wording으로 명시하므로, updated lifecycle과 기존 checklist의 관계도 이제 추적 가능합니다.

### Superseded wording

- **CHK013**: incompatible host failure는 **비어 있지 않은** target에 대해 unoptimized publish 전에 발생합니다. 빈 target의 renderer-independent 0-byte publish는 FR-007/SC-008의 의도된 예외입니다.
- **CHK016**: renderer capability가 없는 host를 성공적인 static-copy case로 보지 않는 규칙은 non-empty target에만 적용됩니다. empty target의 static copy는 이제 명시적 성공 requirement이므로, 과거 질문의 무조건적 표현은 대체되었습니다.
