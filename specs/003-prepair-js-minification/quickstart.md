# Quickstart: Prepair JavaScript Minification

## Prerequisites

- Node.js 20+와 project dependencies가 설치되어 있어야 합니다.
- Hexo host가 theme `scripts/index.js`를 load해야 합니다.
- 비어 있지 않은 `source/js/prepair.js`에는 active `.js → .js` renderer와 `after_render:js` lifecycle capability가 필요합니다. Hexo 8.1.1 core는 이 capability를 제공합니다.
- `source/js/prepair.js`는 theme maintainer가 직접 작성합니다. 이 feature는 source runtime behavior, settings, 또는 script injection을 만들지 않습니다.

## Test-Driven Implementation Order

1. `scripts/filters/__tests__/prepair-asset.test.js`와 `scripts/__tests__/index.test.js`를 먼저 작성합니다. test는 inline source text, temporary paths, mocked filesystem/Hexo registry를 사용합니다.
2. production module을 만들기 전에 scoped test를 실행해 RED failure가 absent filter/import 때문임을 확인합니다.
3. RED contract에는 normal-completion 및 deterministic-throwing valid fixture의 isolated-realm observation equivalence, protected name/property retention, local mangling, exact non-target bypass, empty source with/without renderer success, missing source, non-empty renderer-unavailable, classic syntax, dynamic import, Terser failure, stale-success 방지가 포함되어야 합니다.
4. `scripts/filters/prepair-asset.js`와 최소 `scripts/index.js` import를 구현합니다. custom renderer를 추가하지 않고 user-authored `source/js/prepair.js`를 만들거나 바꾸지 않습니다.
5. all feature tests가 GREEN인 뒤에만 refactor하고 scoped suite를 다시 GREEN으로 확인합니다.
6. `npm run test:unit:coverage -- scripts/filters/__tests__/prepair-asset.test.js scripts/__tests__/index.test.js`로 feature scope coverage 80% 이상을 확인합니다.

## Manual Hexo Verification

1. active host가 non-empty `.js`를 renderable로 등록하고 `js` output을 제공하는지 확인합니다. Hexo 8.1.1 core에서는 plain `js → js` renderer가 기본 제공됩니다.
2. maintainer-provided `source/js/prepair.js`에 named function, top-level variable, property name, long local identifier를 포함한 classic script sample을 작성합니다.
3. host의 normal generation command를 실행합니다.
4. `/js/prepair.js`가 하나만 생성되고 named function·top-level variable·property name은 유지되며 eligible local name은 단축됐는지 확인합니다.
5. `/js/ui.js`와 다른 JavaScript asset의 bytes/path가 변하지 않았는지 비교합니다.
6. missing, invalid syntax, static `import`/`export`, dynamic `import()`, non-empty renderer-unavailable은 path/reason을 포함해 fail하는지 확인합니다. empty source는 renderer가 없는 mocked host에서도 0-byte `/js/prepair.js`로 success하는지 확인합니다.
7. one generation 중 source 변경은 보장 범위 밖이며, 변경 후 새 generation에서 다시 검증합니다.

## Final Quality Gates

```bash
npm run lint
npm test
```
