# Phase 1 Data Model: Prepair JavaScript Minification

이 feature에는 persistent data가 없습니다. 모든 entity는 one Hexo generation 안에서만 존재하는 build-time contract입니다.

## Authoritative Source Asset

| Field | Meaning | Validation |
|---|---|---|
| `sourcePath` | `source/js/prepair.js`의 normalized absolute path | 존재해야 하며 target identity의 유일한 기준입니다. |
| `sourceText` | theme maintainer가 작성한 JavaScript text | empty string을 허용합니다. |
| `isEmpty` | `sourceText.length === 0` | true이면 capability·syntax·Terser validation을 건너뜁니다. |
| `scriptKind` | `classic` | non-empty input에 static `import`/`export` declaration 또는 dynamic `import()` expression이 있으면 invalid입니다. |
| `validationState` | `unseen`, `empty-noop`, `valid`, `invalid` | `before_generate`가 source와 non-empty validation을 수행합니다. |

## Renderer Capability and Rendered Asset

| Field | Meaning | Validation |
|---|---|---|
| `rendererCapability` | active host의 `.js` input 및 `.js` output renderer | non-empty target에는 required, empty target에는 not required입니다. |
| `renderPath` | Hexo asset generator가 받은 asset path | normalized `sourcePath`와 exact equality일 때만 target입니다. |
| `deliveryMode` | `rendered-optimized`, `rendered-empty-noop`, 또는 `static-empty-copy` | non-empty target은 `rendered-optimized`; empty target은 renderer 유무에 따라 `rendered-empty-noop` 또는 `static-empty-copy`입니다. |
| `renderedText` | `after_render:js` input text | non-target은 byte-identical로 반환합니다. |
| `publicPath` | target 공개 결과 경로 | `/js/prepair.js` 하나만 존재합니다. |

## Transformation Contract

| Field | Meaning | Validation |
|---|---|---|
| `functionNames` | all named function names and definitions | result에서 name과 definition이 모두 유지됩니다. |
| `topLevelNames` | script top-level variable/function names | result에서 원래 이름을 유지합니다. |
| `propertyNames` | source property names | result에서 변경하지 않습니다. |
| `localIdentifiers` | local scope의 mangle-eligible names | result에서 단축될 수 있습니다. |
| `byteSize` | input/output byte count | eligible 1KB fixture의 non-empty output은 input보다 작아야 합니다. |
| `fixtureObservation` | fixture-owned global result, ordered call log, completion 또는 exception record | normal and deterministic-throwing valid fixture 각각의 isolated source/output realm result가 일치해야 합니다. |

## Generation Diagnostic

| Field | Meaning | Validation |
|---|---|---|
| `sourcePath` | failing target path | 항상 `source/js/prepair.js`를 포함합니다. |
| `reason` | `missing`, `renderer-unavailable`, `classic-syntax`, `dynamic-import`, `terser-parse`, `transform-failure` | empty no-op에는 diagnostic이 없습니다. |
| `stage` | `before_generate` 또는 `after_render:js` | failure origin을 구분합니다. |
| `outcome` | `failed` | current generation을 success로 보고하지 않습니다. |

## State Transitions

```text
unseen → empty-noop → static-empty-copy → published
unseen → valid → rendered → optimized → published
unseen → invalid → failed
valid → rendered → failed
non-target asset → bypassed
```

`failed`는 old public file 삭제를 뜻하지 않습니다. current generation이 성공으로 끝나지 않아야 한다는 FR-008의 result state입니다. source 변경이 one generation 중 발생하는 경우는 contract 범위 밖이며 다음 generation에서 다시 검증합니다.
