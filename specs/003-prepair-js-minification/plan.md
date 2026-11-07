# Implementation Plan: Prepair JavaScript Minification

**Branch**: `[003-prepair-js-minification]` | **Date**: 2026-09-28 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/003-prepair-js-minification/spec.md`
**Constitution**: CarpeDiem Constitution v1.1.0

## Summary

테마 관리자가 작성한 `source/js/prepair.js` 하나만 처리합니다. 비어 있지 않은 classic browser script는 Hexo의 기존 `js → js` renderer를 거쳐 `after_render:js`에서 Terser format minification과 local-identifier mangling을 적용합니다. 모든 명명된 함수·최상위 binding·property name을 보존하기 위해 semantic compression은 사용하지 않습니다. 빈 source는 renderer capability와 무관한 no-op이며, Hexo asset route가 같은 공개 경로에 0-byte 결과 하나를 제공합니다. custom renderer, HTML injection, `/js/ui.js` bundle ownership 변경은 범위 밖입니다.

## Technical Context

**Language/Version**: Node.js 20+ CommonJS; Hexo active host 8.1.1 verified; capability-based supported-host boundary  
**Primary Dependencies**: Hexo extension API; existing `terser` 5.44.1; Node `path`, `fs`, `vm` built-ins  
**Storage**: N/A — generation-local validation and transform state only  
**Testing**: Vitest 4 unit tests with mocked Hexo registry/filesystem; isolated script realms for source/output fixture observations; manually verified Hexo asset-route behavior  
**Target Platform**: Hexo theme generation on Node.js 20+  
**Project Type**: Hexo SSR theme extension  
**Performance Goals**: 한 generation에서 target 하나만 한 번 변환; non-target text는 byte-identical bypass; eligible 1KB fixture는 output byte size 감소  
**Constraints**: classic browser script only; static `import`/`export` declaration과 dynamic `import()` expression 거절; all named functions/top-level bindings/property names 보존; local identifier만 mangling; 빈 input은 renderer 없이도 success; no new dependency  
**Scale/Scope**: one maintainer-owned source asset, one filter module, one registration seam, two feature test files

## Constitution Check

### Before Phase 0 Research

| Principle | Status | Evidence |
|---|---|---|
| I. SSR-First Rendering | Pass | CommonJS Hexo build-time filter만 추가하며 React render path·browser global을 사용하지 않습니다. |
| II. Accessibility by Default | N/A | markup이나 client interaction을 변경하지 않습니다. |
| III. Strict Type Safety | N/A | 기존 CommonJS Hexo script layer만 변경합니다. |
| IV. Atomic Design Architecture | N/A | React component를 추가하지 않습니다. |
| V. Stateless Prop-Driven Components | N/A | component state나 SSR event handler를 추가하지 않습니다. |
| VI. Clean Code Discipline | Pass | source inspection, capability validation, target predicate, transform을 분리합니다. |
| VII. Automated Quality Gates | Pass | unit test, coverage, `npm run lint`, `npm test`를 task-level gate로 둡니다. |
| VIII. Test-Driven Delivery | Pass | production module 전에 RED test와 confirmed failure를 요구합니다. |

### After Phase 1 Design

Pass. Design은 Hexo core renderer를 덮어쓰지 않고, 빈 source의 static-route no-op과 비어 있지 않은 source의 capability gate를 분리합니다. Terser compression을 비활성화해 all-named-function retention을 보장하며, property·top-level mangling도 사용하지 않습니다.

## Verified Hexo Lifecycle

1. Hexo 8.1.1 core registers a synchronous plain `js → js` renderer during initialization.
2. Theme source processor는 source file을 renderer 조회와 무관하게 `Asset`으로 저장합니다.
3. asset generator는 `asset.renderable && render.isRenderable(path)`일 때만 `Render.render()`를 호출합니다. renderer가 없으면 source stream을 같은 route로 복사합니다.
4. renderer가 있을 때 `Render.render()`는 renderer result 뒤 `after_render:js` filter를 실행합니다.
5. 따라서 empty target은 preflight에서 capability 검사를 건너뛰고 static-copy route가 0-byte `/js/prepair.js`를 제공할 수 있습니다. 비어 있지 않은 target은 capability가 없으면 route 생성 전에 실패해야 합니다.

## Project Structure

### Documentation (this feature)

```text
specs/003-prepair-js-minification/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── prepair-asset-processing.md
└── tasks.md                 # `/speckit-tasks`에서 갱신
```

### Source Code (repository root)

```text
scripts/
├── index.js                             # existing registration seam; modify
├── filters/
│   ├── prepair-asset.js                 # new target-only preflight/filter
│   ├── ui-bundler.js                    # existing; unchanged
│   └── __tests__/
│       └── prepair-asset.test.js        # new
└── __tests__/
    └── index.test.js                    # new registration integration test

source/
└── js/
    └── prepair.js                       # maintainer-owned input; never created or replaced by this feature
```

**Structure Decision**: `scripts/` is the existing Hexo extension boundary and `scripts/index.js` remains the sole registration seam. No `module/`, `modules/`, `src/`, custom renderer, or separate bundling layer is added. `/js/ui.js` remains owned by `scripts/filters/ui-bundler.js`.

## Complexity Tracking

No constitution violation or complexity exception is required.
