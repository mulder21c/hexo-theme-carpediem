# Prepair Asset Processing Contract

## Purpose

이 contract는 user-authored `source/js/prepair.js`가 Hexo generation에서 `/js/prepair.js`로 제공되는 build-time interface를 정의합니다. HTTP API, persistent state, HTML injection, browser runtime API는 제공하지 않습니다.

## Lifecycle Interface

| Stage | Input | Required behavior | Output |
|---|---|---|---|
| `before_generate` | authoritative source path and text | source missing이면 fail합니다. empty source이면 renderer capability 검사 없이 `empty-noop`으로 success합니다. non-empty source이면 compatible `js → js` renderer, classic grammar, dynamic-import policy, Terser processability를 no-write validation합니다. | next stage 또는 path/reason throw |
| Hexo asset generator | theme asset | empty source에 renderer가 없으면 static-copy route가 0-byte `/js/prepair.js`를 publish합니다. non-empty source에는 compatible renderer가 required입니다. | one public asset |
| Hexo core `js → js` renderer | non-empty renderable target | core plain renderer가 source text를 반환합니다. feature는 renderer를 등록·override하지 않습니다. | same JavaScript text |
| `after_render:js` | rendered text and asset `data.path` | target이 empty이면 exact empty text를 no-op으로 반환하고, non-empty target만 normalized absolute path exact match 후 transform합니다. | target transformed/empty text, non-target exact input text |

## Target Selection

- authoritative target은 `source/js/prepair.js` 하나입니다.
- path comparison은 normalized absolute path exact equality입니다.
- basename, substring, public filename alone으로 target을 선택해서는 안 됩니다.
- `/js/ui.js`, `prepair-helper.js`, 기타 non-target JavaScript는 feature filter에서 byte-identical입니다.

## Transformation Contract

- non-empty target은 classic browser script로 처리합니다.
- static `import`/`export` declaration과 dynamic `import()` expression은 preflight error입니다.
- empty target은 renderer capability와 관계없이 valid no-op이며 same public path에 empty output 하나를 제공합니다.
- Terser invocation은 `module: false`, `toplevel: false`, `keep_fnames: true`, `compress: false`, local-only `mangle`, `mangle.properties: false`, comment removal을 사용합니다.
- all named function name/definition, top-level variable/function name, property name은 유지합니다.
- eligible local identifier만 mangling 대상입니다.
- normal-completion fixture와 deterministic-throwing valid fixture의 source/output은 same fixture initial state/mocks를 제공한 separate isolated realms에서 실행하고 fixture observation을 비교합니다. 두 realm은 global state와 execution history를 공유하지 않습니다.

## Error Contract

| Condition | Required diagnostic | Generation result |
|---|---|---|
| source missing | `source/js/prepair.js`와 `missing` reason | fail |
| non-empty target의 renderer unavailable/non-JS output | source path와 `renderer-unavailable` reason | fail |
| static `import`/`export` declaration | source path와 `classic-syntax` reason | fail |
| dynamic `import()` expression | source path와 `dynamic-import` reason | fail |
| Terser parse/transform failure | source path와 underlying reason | fail |
| empty target with or without renderer | diagnostic 없음 | publish empty output |
| non-target input | diagnostic 없음 | unchanged bypass |

Failure는 fallback 또는 stale output을 current generation success로 기록해서는 안 됩니다.

## Explicit Non-Ownership

- `source/js/prepair.js` runtime behavior는 theme maintainer가 소유합니다.
- fixture observation 밖의 DOM, network, timer, external browser API behavior는 build-time equivalence test 범위 밖입니다.
- script injection/document placement, `/js/ui.js` generation, UI manager bundle ownership, preferences storage/UI는 범위 밖입니다.
