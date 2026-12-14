# Testing and Storybook Rules

## Unit Test Coverage Expectations

- `*.helper.ts`, `*.ui.ts`, and public `index.tsx` files should each have corresponding unit tests.
- Keep component tests and their helpers under the component directory, preferably in a local `__tests__/` directory.
- Do not put tests or test helpers in `scripts/`; Hexo treats it as a special scripts directory.
- File naming: `*.test.ts` or `*.test.tsx`.

## Test Responsibility Split

- Helper tests: pure logic and edge cases.
- UI tests: DOM behavior, timers, events, and cleanup.
- TSX tests: markup, ARIA, and props-to-DOM mapping.

## Bootstrap Handoff Verification

For components with a client-side manager and bootstrap attributes:

- Initialize the actual production manager from actual SSR markup. Verify that every component-owned bootstrap attribute is removed from the root and related or child elements after initialization, including any optional or unread attributes emitted by the component, while caller-owned and other features' attributes remain unchanged.
- Verify that registration and interaction setup are complete before bootstrap attributes are removed and that interactions continue to work afterward.
- Exercise an initialization failure after partial setup. Verify that the initial bootstrap contract and manager-owned DOM state are restored, resources and ownership are released, and initialization can be retried.
- Verify that `destroy()` restores the original presence and values of bootstrap attributes and other required initial DOM state, and that a new manager can register the restored component.
- Verify the initial SSR appearance without JavaScript, the appearance after bootstrap removal, and applicable interaction-driven visual changes in a browser. Follow [SCSS and Theme Workflow](./scss-and-theme-workflow.md) for the prohibition on `data-*` stylesheet selectors.

## Storybook Expectations

- Keep stories (`*.stories.tsx`) for visual components.
- Storybook `play` should be used for smoke/regression checks.
- Storybook checks do not replace unit tests.
- Stories should render without runtime errors.
- Story-only work is out of TDD scope: do not add unit tests for `*.stories.tsx`.
- Stories are verified by `play` smoke checks and error-free rendering, not by unit tests.
- "Storybook checks do not replace unit tests" constrains coverage claims for implementation files; it does not require a unit test alongside a new story.
- If story work also changes `index.tsx`, `*.helper.ts`, or `*.ui.ts`, TDD applies to that change.
