# Tasks: Prepair JavaScript Minification

**Input**: Design documents from `/specs/003-prepair-js-minification/`  
**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/prepair-asset-processing.md`, `quickstart.md`  
**Constitution**: CarpeDiem Constitution v1.1.0

**Tests**: Required. Constitution VIII requires RED → confirmed failure → minimum GREEN → REFACTOR → re-GREEN. All RED tests use inline source strings, temporary paths, mocked filesystem/Hexo registry, and separate isolated script realms. They must never create, edit, or delete the theme-maintainer-owned `source/js/prepair.js`.

**Verified lifecycle premise**: A supported host provides an active core `js → js` renderer and `after_render:js` lifecycle for a non-empty target. This feature never registers or overrides a renderer. An empty target succeeds before capability validation and relies on the host asset route to deliver a 0-byte `/js/prepair.js` even when no renderer is available.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel because it changes a different file and has no unfinished prerequisite.
- **[US#]**: User-story traceability label.
- Every task names an affected file or exact command target.

## Phase 1: Setup — RED Contract Foundation

**Purpose**: Establish the complete executable contract before a production filter or registration import exists.

- [X] T001 [P] Add RED `US1 target optimization`, `US2 non-target protection`, and `US3 generation diagnostics` describe groups to `scripts/filters/__tests__/prepair-asset.test.js`. Use test-local paths/text and require: normal-completion and deterministic-throwing valid fixture observation equivalence in separately created identically configured realms; all named declaration/expression/nested-function definitions, top-level bindings, and property names retained; eligible locals shortened and a 1KB fixture reduced; exact normalized target selection and byte-identical non-target bypass; missing/invalid/Terser failures; static `import`/`export` and executable dynamic `import()` diagnostics; comment, string, and template raw-text `import(` false-positive fixtures accepted; empty input success in renderer-capable and renderer-unavailable registries with emptiness evaluated before capability checks; and no stale-success result.
- [X] T002 [P] Add a mocked Hexo registration RED test in `scripts/__tests__/index.test.js` proving that loading `scripts/index.js` loads the prepair filter registration without creating or overriding a JavaScript renderer.
- [X] T003 Run `npm test -- scripts/filters/__tests__/prepair-asset.test.js scripts/__tests__/index.test.js`; record RED failure caused by the missing `scripts/filters/prepair-asset.js` and its `scripts/index.js` import, not by a test defect.

---

## Phase 2: Foundational — Confirmed RED Gate

**Purpose**: Prove the shared lifecycle contract without adding redundant production infrastructure.

No production task belongs in this phase. T003 is the required confirmed RED gate; adding a custom renderer, an injector, or a second bundling layer would contradict the plan.

**Checkpoint**: The tests fail for the expected absent production modules, so implementation may now begin with only the P1 filter behavior.

---

## Phase 3: User Story 1 — Target Script Optimization (Priority: P1) 🎯 MVP

**Goal**: A valid non-empty maintainer-authored `source/js/prepair.js` reaches its original public path as one executable, smaller classic script while retaining protected names and definitions.

**Independent Test**: Run the `US1 target optimization` group in `scripts/filters/__tests__/prepair-asset.test.js`. For normal-completion and deterministic-throwing fixtures, compare fixture-owned global result, ordered call log, and completion or exception record after executing source and result in separate realms with identical initial state/mocks; assert protected names/definitions remain, eligible locals shorten, and the 1KB fixture shrinks.

- [X] T004 [US1] Implement target transformation helpers and the `after_render:js` handler in `scripts/filters/prepair-asset.js` with Terser `module: false`, `toplevel: false`, `keep_fnames: true`, **`compress: false`**, local-only `mangle` with `toplevel: false` and `keep_fnames: true`, `mangle.properties: false`, and comment removal; preserve every named function definition, top-level binding, and property name.
- [X] T005 [US1] Load `scripts/filters/prepair-asset.js` from `scripts/index.js` without changing Hexo's JavaScript renderer, `/js/ui.js` ownership, HTML injection, or `source/js/prepair.js`.
- [X] T006 [US1] Run `npm test -- scripts/filters/__tests__/prepair-asset.test.js -t "US1 target optimization"` and `npm test -- scripts/__tests__/index.test.js`; confirm target transformation, isolated-realm observations, protected-name retention, local mangling, size reduction, and filter-only registration are GREEN.

**Checkpoint**: A valid target transforms at its existing public path; source runtime behavior and document delivery remain outside the feature.

---

## Phase 4: User Story 2 — Non-target JavaScript Protection (Priority: P2)

**Goal**: Only the authoritative source asset is selected; every other JavaScript asset remains byte-identical at its existing public path.

**Independent Test**: Feed the handler the authoritative normalized absolute path and lookalikes including `/js/ui.js`, `prepair-helper.js`, and separator variants. Only the authoritative source path may transform; every non-target input returns the exact original string.

- [X] T007 [US2] Implement the target predicate in `scripts/filters/prepair-asset.js` with normalized absolute-path exact equality between `data.path` and `source/js/prepair.js`; return the original string exactly for every non-target asset.
- [X] T008 [US2] Run `npm test -- scripts/filters/__tests__/prepair-asset.test.js -t "US2 non-target protection"`; confirm the target-only predicate and byte-identical bypass are GREEN.

**Checkpoint**: `/js/ui.js` and every non-target JavaScript asset are outside the transform scope.

---

## Phase 5: User Story 3 — Generation Failure Diagnostics (Priority: P3)

**Goal**: Missing, incompatible, or invalid target input fails the current generation with an actionable reason, while an empty target remains renderer-independent success.

**Independent Test**: Mock missing source, non-empty target with absent/non-JS-output renderer, invalid classic syntax, static `import`/`export`, executable dynamic `import()`, and Terser parse/transform failure. Each invalid case must reject during `before_generate` with `source/js/prepair.js` plus its reason. Empty source must publish an empty result both with and without a renderer, and `import(` inside comments, strings, or template raw text must not fail classic-script validation.

- [X] T009 [US3] Implement no-write `before_generate` preflight in `scripts/filters/prepair-asset.js`: verify source existence; classify empty text as `empty-noop` before renderer, syntax, or Terser validation; for non-empty text require active `.js → .js` renderer and `after_render:js` capability; parse classic syntax with `vm.Script`; reject static module declarations and only executable dynamic `import()` via token-aware inspection; and validate Terser processability with source-path, stage, and reason diagnostics.
- [X] T010 [US3] Preserve the current-generation failure contract in `scripts/filters/prepair-asset.js` so preflight and transform errors cannot report an earlier `/js/prepair.js` as successful current output, while leaving old-file cleanup and one-generation source changes outside the feature guarantee.
- [X] T011 [US3] Run `npm test -- scripts/filters/__tests__/prepair-asset.test.js` and `npm test -- scripts/__tests__/index.test.js`; confirm all named groups are GREEN, including empty source with/without renderer, capability diagnostics, token-aware dynamic-import positive/negative cases, failure diagnostics, and stale-success prevention.
- [X] T012 [US3] Refactor only `scripts/filters/prepair-asset.js` after T011 is GREEN, then rerun `npm test -- scripts/filters/__tests__/prepair-asset.test.js` and `npm test -- scripts/__tests__/index.test.js` to confirm the complete filter and registration contract remains GREEN.

**Checkpoint**: Non-empty unsupported or invalid input fails early with a reason; an empty target is a renderer-independent no-op.

---

## Phase 6: Polish & Cross-Cutting Verification

**Purpose**: Validate coverage, real host behavior, and repository quality gates without claiming ownership of the maintainer-authored input.

- [X] T013 [P] Run `npm run test:unit:coverage -- scripts/filters/__tests__/prepair-asset.test.js scripts/__tests__/index.test.js`; confirm at least 80% coverage for `scripts/filters/prepair-asset.js`.
- [ ] T014 [P] Perform valid-target, non-target, non-empty renderer-unavailable, empty-without-renderer, and failure-path verification from `specs/003-prepair-js-minification/quickstart.md` with a maintainer-provided `source/js/prepair.js`; do not create, overwrite, or delete that asset.
- [ ] T015 Run `npm run lint` and `npm test` from `package.json`; resolve only regressions caused by `scripts/filters/prepair-asset.js`, `scripts/index.js`, or their tests.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: T001 and T002 may run in parallel; T003 requires both and proves RED before production code exists.
- **Phase 2 (Foundational)**: Contains no additive production task. The T003 confirmed-RED result blocks all implementation.
- **User Story 1 (P1)**: T004 → T005 → T006 provides the target transformation MVP.
- **User Story 2 (P2)**: T007 → T008 follows US1 because both change `scripts/filters/prepair-asset.js`.
- **User Story 3 (P3)**: T009 → T010 → T011 → T012 follows US2 because it changes the same filter and performs the single REFACTOR only after full GREEN.
- **Phase 6 (Polish)**: T013 and T014 may run in parallel after T012; T015 is the final gate.

### User Story Dependency Graph

```text
Phase 1 RED tests → Phase 2 confirmed RED → US1 target optimization → US2 target isolation
  → US3 preflight diagnostics → Phase 6 coverage, host verification, and quality gates
```

### TDD Ordering

1. T001–T002 define all behavior using test-local fixtures and mocks; no task creates the user-owned source asset.
2. T003 records the expected RED failure before production modules exist.
3. T004–T011 implement the one filter unit until all US1, US2, and US3 groups are GREEN.
4. T012 is the only REFACTOR task and reruns the complete scoped suite.
5. T013 verifies feature coverage before the final lint and test gate in T015.

## Parallel Opportunities

### Phase 1

```text
Task: "Add RED filter contract tests in scripts/filters/__tests__/prepair-asset.test.js"
Task: "Add RED registration integration test in scripts/__tests__/index.test.js"
```

### Phase 6

```text
Task: "Run feature coverage for scripts/filters/prepair-asset.js"
Task: "Perform quickstart host verification with a maintainer-provided source/js/prepair.js"
```

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete T001–T003 and record the confirmed RED baseline.
2. Complete T004–T006 to deliver filter-only target optimization without adding a renderer.
3. Stop at the US1 checkpoint and validate its scoped test group before changing target selection or diagnostics.

### Incremental Delivery

1. US1 provides valid target optimization with the semantic-compression safeguard.
2. US2 restricts that behavior to the authoritative source and protects every other asset.
3. US3 adds empty-first preflight, capability diagnostics, and token-aware classic-script validation.
4. Phase 6 verifies coverage, actual host routing, lint, and the complete unit suite.

## Notes

- `source/js/prepair.js` is a theme-maintainer-owned input. No task creates, edits, or deletes it; test-local strings and temporary paths are the only fixtures.
- Do not add or override a JavaScript renderer, script injector, custom bundling layer, runtime dependency, preference behavior, storage, or settings UI.
- `[P]` appears only where tasks can proceed independently without changing the same production file or fixture.
