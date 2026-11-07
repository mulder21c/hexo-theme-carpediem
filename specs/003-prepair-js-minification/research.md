# Phase 0 Research: Prepair JavaScript Minification

## Decision 1: Hexo core lifecycle를 사용하고 custom renderer를 만들지 않는다

**Decision**: active host가 제공하는 `js → js` renderer와 `after_render:js` lifecycle을 사용한다. feature-owned renderer는 등록하지 않는다.

**Evidence**:

- active Hexo 8.1.1 core의 `dist/plugins/renderer/index.js`는 `renderer.register('js', 'js', plain, true)`를 등록합니다.
- `Render.render()`는 renderer result 뒤 `after_render:js`를 실행합니다.

**Rationale**: Hexo 8.1.1 core는 `renderer.register('js', 'js', plain, true)`를 등록한다. theme asset generator는 renderer가 있을 때만 `Render.render()`를 호출하고, 그 결과에 `after_render:js`를 실행한다. custom renderer는 현재 core pass-through behavior를 덮어쓰는 중복이다.

**Alternatives considered**:

- custom `js → js` renderer 등록: existing core behavior를 덮어쓰고 lifecycle surface를 늘리므로 거절합니다.
- static file을 public directory에서 직접 수정: asset route ownership과 `after_render:js` requirement를 위반하므로 거절합니다.
- 다른 source extension 사용: user-authored input path requirement와 다르므로 거절합니다.

## Decision 2: empty target은 renderer capability보다 먼저 no-op success로 처리한다

**Decision**: `before_generate`는 source 존재를 먼저 검사하고 source text가 empty이면 renderer capability·classic syntax·Terser validation을 수행하지 않고 success로 끝낸다. Hexo asset route는 renderer가 없는 경우에도 source stream을 `js/prepair.js` route로 복사하므로 empty output을 제공합니다.

**Evidence**:

- Hexo theme source processor는 renderer를 조회하지 않고 source file을 asset으로 기록합니다.
- asset generator는 `isRenderable(path)`가 false이면 source stream을 route에 등록하며, renderer가 비어 있는 isolated registry에서도 `js/prepair.js` 0-byte result를 반환했습니다.

**Rationale**: Hexo theme source processor는 asset을 renderer와 무관하게 저장하고, asset generator는 renderer가 없을 때 static-copy branch를 사용한다. 0-byte stream도 route writer가 정상 file로 publish한다. 이는 FR-007·SC-008의 renderer-independent empty no-op contract를 만족합니다.

**Alternatives considered**:

- renderer-unavailable을 empty input보다 먼저 실패: user-selected FR-007·SC-008을 위반합니다.
- feature code가 public output을 직접 생성: Hexo route ownership을 침범합니다.

## Decision 3: non-empty target만 capability gate와 exact-path filter 대상으로 한다

**Decision**: non-empty source는 active `.js → .js` renderer와 `after_render:js` lifecycle capability가 있어야 합니다. capability가 없거나 renderer output extension이 `js`가 아니면 preflight가 `renderer-unavailable` diagnostic으로 current generation을 실패시킵니다. `after_render:js` handler는 normalized absolute `data.path`가 authoritative source path와 exact equality일 때만 transform하며, non-target string은 그대로 반환합니다.

**Rationale**: non-empty target이 filter를 우회하면 SC-001, SC-004, SC-005를 충족할 수 없습니다. exact path comparison은 lookalike filename과 `/js/ui.js` 변경을 막습니다.

**Alternatives considered**:

- basename/substr matching: `prepair-helper.js`를 잘못 변환할 수 있어 거절합니다.
- renderer-unavailable에서 non-empty source를 static copy success로 처리: minification success contract를 위반하므로 거절합니다.

## Decision 4: semantic compression 없이 format minification과 local mangling만 사용한다

**Decision**: Terser는 `module: false`, `toplevel: false`, `keep_fnames: true`, `compress: false`, `mangle: { toplevel: false, keep_fnames: true, properties: false }`, `format: { comments: false }`로 실행합니다.

**Evidence**:

- [Terser API reference](https://terser.org/docs/api-reference)는 `keep_fnames`, `toplevel`, `module`, `mangle.properties`의 independent effect를 설명합니다.
- Terser 5.44.1에서 `compress.unused: false`만으로는 immediately invoked named function expression의 definition retention을 보장하지 못했습니다.

**Rationale**: `keep_fnames: true`만으로는 compressor가 unused named function을 제거하거나 named function expression을 다른 expression으로 축약하는 것을 막지 못합니다. `compress: false`는 every named function의 name과 definition retention을 보장하면서 whitespace/comment removal과 local identifier mangling으로 FR-003·SC-004를 충족합니다. `module: false`와 `toplevel: false`는 classic script의 top-level bindings를 보호하고, `properties: false`는 property-name contract를 보호합니다.

**Alternatives considered**:

- `compress.unused: false`만 추가: named function expression의 제거를 막지 못하므로 거절합니다.
- `module: true` 또는 top-level mangling: classic-script/top-level binding contract를 위반합니다.
- property mangling: explicit property-name retention contract를 위반합니다.

## Decision 5: classic-script policy는 parse와 token-aware dynamic-import inspection을 결합한다

**Decision**: preflight는 Node `vm.Script`로 classic-script parse를 수행해 static `import`/`export` declaration을 거절하고, comments·strings·template raw text를 구분하는 token-aware inspection으로 executable `import()` expression도 거절합니다. Terser `module: false` 결과만으로 policy를 판정하지 않습니다.

**Rationale**: Terser는 `module: false`에서도 import-related syntax를 parse/output할 수 있습니다. 단순 regex는 comment와 string literal의 `import(`를 오판할 수 있어 사용할 수 없습니다. no-new-dependency constraint 아래 token-aware inspection은 target-specific policy만 최소로 구현합니다.

**Alternatives considered**:

- Terser parse failure에 의존: static/dynamic import policy를 보장하지 못해 거절합니다.
- 신규 parser dependency 추가: dependency boundary를 넓히므로 거절합니다.
- dynamic `import()` 허용: user-selected classic-script policy와 충돌하므로 거절합니다.

## Decision 6: test-local fixture와 generation-local observation으로 TDD를 유지한다

**Decision**: RED tests는 inline source strings, temporary paths, mocked filesystem/Hexo registry를 사용하며 production `source/js/prepair.js`를 만들거나 바꾸지 않습니다. normal-completion fixture와 deterministic-throwing valid fixture의 source/output은 동일한 initial state와 mock을 제공한 별도 isolated realm에서 실행하고 fixture observation만 비교합니다.

**Rationale**: Constitution VIII의 RED-before-production requirement를 지키며, source author가 소유한 DOM/network/timer behavior까지 build pipeline이 보장한다고 주장하지 않습니다.

**Alternatives considered**:

- user-owned source file를 RED fixture로 작성: ownership과 test isolation을 위반합니다.
- 모든 browser behavior를 비교: feature boundary를 넘어가므로 거절합니다.
