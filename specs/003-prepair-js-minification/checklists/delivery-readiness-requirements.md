# Delivery Readiness Requirements Checklist: Prepair JavaScript Minification

**Purpose**: Review cross-artifact requirement quality before implementation begins, with emphasis on delivery sequencing, ownership boundaries, and release-readiness criteria.
**Created**: 2026-09-27
**Feature**: [spec.md](../spec.md)
**Audience**: Feature reviewer
**Depth**: Standard

## Traceability and Consistency

- [x] CHK001 Are the target source path, generated public path, and target-selection identity stated consistently across the specification, plan, contract, and quickstart? [Consistency, Spec §Functional Requirements, Plan §Technical Context]
- [x] CHK002 Does each behavioral requirement that changes the rendered asset have a traceable contract expectation rather than relying on implementation notes alone? [Traceability, Contract §Behavioral Contract]
- [x] CHK003 Are the renderer ingress requirement and the `after_render:js` transformation requirement specified as complementary stages, with their respective responsibilities unambiguous? [Consistency, Spec FR-001, FR-002]
- [x] CHK004 Is the public `/js/prepair.js` output-path preservation requirement distinguishable from the separate question of how Hexo discovers the source asset? [Clarity, Spec FR-004]
- [x] CHK005 Are exclusions for `/js/ui.js`, script-tag injection, settings UI, and persistent preference behavior expressed consistently across all delivery artifacts? [Scope, Spec §Out of Scope, Plan §Project Structure]
- [x] CHK006 Is the relationship between the user-authored `source/js/prepair.js` and implementation-owned pipeline files explicit enough to prevent the implementation from creating or replacing user content? [Ownership, Gap]

## Delivery Sequencing and Testability

- [x] CHK007 Does the plan require observable failure coverage before creation of production pipeline code, in accordance with the project TDD ordering constraint? [Completeness, Plan §Implementation Strategy]
- [x] CHK008 Are the planned tests partitioned by renderer behavior, target filtering, validation failure, and minification invariants so an individual failure identifies the unmet requirement class? [Completeness, Plan §Testing Strategy]
- [x] CHK009 Are fixture ownership and lifecycle stated so test-only `prepair.js` examples cannot be mistaken for the user-maintained production source asset? [Clarity, Plan §Testing Strategy]
- [x] CHK010 Is an empty but valid target asset represented as a release requirement separate from a missing or syntactically invalid target asset? [Edge Case, Spec FR-006, FR-007]
- [x] CHK011 Are acceptance criteria defined for both successful optimization and the failure path that stops generation before a stale artifact is presented as current output? [Coverage, Spec FR-006, FR-008]
- [x] CHK012 Do release-readiness requirements specify how unchanged non-target JavaScript is distinguished from merely successfully rendered JavaScript? [Measurability, Spec FR-005]

## Ownership and Hexo Lifecycle Boundaries

- [x] CHK013 Is the Hexo lifecycle ownership boundary defined so static-asset routing, renderer dispatch, and `after_render:js` optimization are each assigned to one intentional mechanism? [Architecture, Plan §Implementation Strategy]
- [x] CHK014 Are registration-order assumptions constrained sufficiently to ensure the target renderer is available before the `after_render:js` filter relies on it? [Ambiguity, Plan §Technical Context]
- [x] CHK015 Is the filter target identity specified as a normalized absolute path or equivalent canonical form, rather than a deployment-sensitive URL or relative string? [Clarity, Contract §Input Contract]
- [x] CHK016 Are reload/watch behavior expectations either specified or explicitly excluded, particularly when the user creates, removes, or changes the target source during a development session? [Gap, Quickstart §Development Workflow]
- [x] CHK017 Is the no-injection scope boundary clear enough that a reviewer can reject a change that adds a literal `<script>` tag or alters global injector ownership? [Scope, Spec §Out of Scope]

## Optimization and Compatibility Requirements

- [x] CHK018 Are the required Terser protections for named functions, top-level bindings, unused declarations, and property names stated as separate constraints with no implication that one setting satisfies the others? [Clarity, Research §Decision 5, Contract §Transformation Contract]
- [x] CHK019 Is the distinction between prohibited static `import`/`export` declarations and unsupported dependency resolution for dynamic `import()` explicit, including the source author's runtime responsibility? [Clarity, Research §Decision 4]
- [x] CHK020 Are failure diagnostics required to name the target asset and the actionable reason while avoiding a requirement to expose implementation-dependent stack traces? [Usability, Spec FR-006]
- [x] CHK021 Are classic-browser parse expectations framed as compatibility requirements rather than inferred solely from a particular Terser option? [Clarity, Spec FR-009, Research §Decision 4]
- [x] CHK022 Is the dependency boundary explicit that the existing Terser dependency is used without introducing a new runtime dependency or a separate bundling system? [Scope, Plan §Technical Context]

## Release Criteria and Quality Signals

- [x] CHK023 Are success criteria measurable without requiring an implementation-specific byte count, while still requiring demonstrable size reduction for non-empty optimizable input? [Measurability, Spec SC-001]
- [x] CHK024 Do success criteria cover preservation of observable runtime behavior independently from identifier-preservation requirements? [Completeness, Spec SC-002, SC-003]
- [x] CHK025 Is the expected behavior after a failed generation attempt defined sufficiently to prevent stale target output from being treated as a successful current build? [Risk, Spec FR-008]
- [x] CHK026 Are documentation and quickstart instructions limited to operating the pipeline and diagnosing expected failures, without implying a new theme configuration surface? [Scope, Quickstart §Usage]

## Notes

- This checklist assesses requirement quality and cross-artifact readiness; it does not prescribe implementation steps or executable test cases.
- Resolve items marked `[Gap]` or `[Ambiguity]` in the specification or plan before implementation when they materially affect lifecycle behavior or user-owned source files.

## Replan Recheck — 2026-09-28

The original questions are retained as review history. Against the current replan, **CHK001–018, CHK020–022, CHK025–026 are satisfied**: path/ownership boundaries, RED-first sequencing, fixture isolation, empty input, no-stale-success, core lifecycle ownership, filter identity, source-change scope, diagnostics, classic-script policy, and dependency boundaries are documented consistently.

### Superseded wording and traceability corrections

- **CHK019**: the current policy rejects both static module declarations and executable dynamic `import()` expressions. It does not leave dynamic-import dependency resolution to the source author at runtime; that phrase is superseded by FR-009 and Research Decision 5.
- **CHK023**: its size-reduction trace should cite **SC-004**, not SC-001. The measurable requirement itself is satisfied.
- **CHK024**: observable behavior is measured by **SC-001**, independently from identifier preservation in SC-002, SC-006, and SC-007. Its original SC-002/SC-003-only reference is incomplete, but the requirement coverage is present.

### Resolved by task regeneration

- **CHK018** is now satisfied across the plan, contract, and regenerated Tasks T004: semantic compression is disabled with `compress: false`, so the task-level Terser requirement matches the named-function definition preservation contract.
