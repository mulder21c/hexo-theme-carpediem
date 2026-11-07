# Replan Follow-up Checklist: Prepair JavaScript Minification

**Purpose**: Recheck the remaining cross-artifact requirement gaps exposed by the 2026-09-28 lifecycle replan before implementation.
**Created**: 2026-09-28
**Feature**: [spec.md](../spec.md), [plan.md](../plan.md), [tasks.md](../tasks.md)
**Audience**: Feature reviewer
**Depth**: Focused follow-up

## Task-to-Design Consistency

- [x] CHK001 - Do the task requirements state `compress: false`, rather than only `compress.unused: false`, so they preserve every named function definition consistently with the plan, research, and transformation contract? [Conflict, Tasks §T004, Plan §Summary, Research §Decision 4, Contract §Transformation Contract]
- [x] CHK002 - Do the RED and implementation task requirements explicitly cover an empty target with both renderer-capable and renderer-unavailable hosts, including the requirement that emptiness is decided before capability validation? [Completeness, Tasks §T001/T009, Spec §FR-006–007, SC-008, Plan §Verified Hexo Lifecycle]
- [x] CHK003 - Do the classic-script task requirements require a token-aware distinction between executable dynamic `import()` and the same text inside comments, strings, or template raw text, rather than leaving that policy only in research? [Clarity, Tasks §T001/T009, Spec §FR-009, Research §Decision 5]

## Notes

- All follow-up items are complete: T004 supplies `compress: false`; T001/T009 supply both renderer states, empty-first validation, and token-aware dynamic-import fixtures/policy. This is not an implementation test plan.
- The historical checklists retain their original questions; their 2026-09-28 recheck sections record satisfied and superseded items without rewriting prior review evidence.
