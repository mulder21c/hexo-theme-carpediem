# Accordion Verification

## T013 Storybook interaction

The `Default` story uses the production manager and checks pointer, Enter, and
Space interactions against panel visibility and `aria-expanded`.

| Engine   | Result | Evidence                                                                                       |
| -------- | ------ | ---------------------------------------------------------------------------------------------- |
| Chromium | PASS   | `vitest run --project 'storybook (chromium)' components/molecules/Accordion/index.stories.tsx` |
| WebKit   | PASS   | `vitest run --project 'storybook (webkit)' components/molecules/Accordion/index.stories.tsx`   |
| Firefox  | PASS   | The three-engine run passed after isolating the browser's app-data directory.                  |

The first three-engine run also reported Chromium and WebKit module import
failures after Vite re-optimized dependencies and reloaded the tests. Both
passed when rerun individually. Engine tests do not verify actual browser
products or physical touch devices. US1 independent verification remains
incomplete until the remaining required checks pass.

An isolated Playwright Firefox launch also timed out after 10 seconds. Its
output reported `sandbox_extension_issue_file_to_process failed` for
`plugin-container.app` with `Operation not permitted` and a software graphics
framebuffer error. On macOS 27.2.1, running the test with
`CFFIXED_USER_HOME=/private/tmp/carpediem-firefox-test` after creating its
`Library/Application Support` directory allowed Firefox to start and all three
engines to pass. This matches the profile-directory issue reported at
https://github.com/microsoft/playwright/issues/42768; the individual cause on
this machine has not been independently established.

The Vitest Firefox instance now creates a temporary app-data directory on
macOS 27 and removes it on normal process exit. A subsequent run of
`vitest run --project storybook components/molecules/Accordion/index.stories.tsx`
passed on Chromium, Firefox, and WebKit without setting an environment variable.

## T014 coordinate input

Command: `node components/molecules/Accordion/__tests__/touch-check.mjs`.
All checks used Playwright contexts with `hasTouch: true`, and verified both
opening and closing the first item while the second independent item remained open.

| Engine   | Pointer: content / icon / padding | Touch: content / icon / padding |
| -------- | --------------------------------- | ------------------------------- |
| Chromium | PASS / PASS / PASS                | PASS / PASS / PASS              |
| Firefox  | PASS / PASS / PASS                | PASS / PASS / PASS              |
| WebKit   | PASS / PASS / PASS                | PASS / PASS / PASS              |

Touch results are browser emulation; no physical touch device was tested. On
macOS, the check creates and removes an isolated Firefox app-data directory.

## T016 isolated Hexo build and JavaScript availability

Command: `node components/molecules/Accordion/__tests__/no-js-check.mjs`.
Hexo 8.1.1 built a temporary theme copy and site. The fixture supplies an empty
`prepair.js` only in that temporary copy. The generated HTML, CSS, and
production UI bundle were served locally and verified with Chromium.

| Condition           | CSS and initial state | Bundle request     | Manager initialization | Header activation |
| ------------------- | --------------------- | ------------------ | ---------------------- | ----------------- |
| JavaScript disabled | PASS                  | Not requested      | No                     | State unchanged   |
| UI bundle blocked   | PASS                  | Failed as intended | No                     | State unchanged   |
| Normal load         | PASS                  | Loaded             | Yes, explicitly        | Opened the panel  |

The initial state checks include both Header–Panel ID relationships,
`aria-expanded`, panel visibility, and the computed Accordion header style.
The normal-load check confirms the other independent item remains open. These
results are actual isolated Hexo build and browser results; they are separate
from the static renderer unit test and do not represent Firefox or WebKit runs.

## T021 mixed groups

The mixed-groups Storybook play passed in Chromium, Firefox, and WebKit. It
checks single-open, multiple-open, independent items, and group isolation.

## T026 accessible navigation

The Storybook play passed in Chromium, Firefox, and WebKit. It checks the
accessible names of text and icon-only headers, arrow and Home navigation,
closed-panel tab exclusion, and focus return when a group closes a panel.

## T029 isolated Hexo configuration validation

Command: `vitest run --project unit components/molecules/Accordion/__tests__/accordion-build.integration.test.ts`.
Each case builds a separate temporary site and theme copy with Hexo 8.1.1,
without `--bail` or access to the user's generated site.

| Case                                          | Result | Evidence                                                   |
| --------------------------------------------- | ------ | ---------------------------------------------------------- |
| Valid single item                             | PASS   | Exit code 0 and generated HTML contains the panel content. |
| Missing Panel                                 | PASS   | Nonzero exit and Accordion Item diagnostic.                |
| Multiple default-open items in a single group | PASS   | Nonzero exit and Accordion Group diagnostic.               |
| Empty Panel ID                                | PASS   | Nonzero exit and Accordion Panel diagnostic.               |

Before the renderer fix, the invalid cases produced an empty HTML file and
exited with status 0. The renderer now reports Accordion configuration errors
and marks the generate process as failed even when Hexo catches the error.

## T037 presentation and visibility

The presentation, visible-order and outlined-order Storybook plays passed in
Chromium, Firefox and WebKit. They cover nine size and variant combinations,
minimum header heights, icon orientation, keyboard focus, group boundaries,
and visible item changes. The coordinate script additionally verified actual
pointer hover and emulated light/dark color schemes in each engine, as well as
icon direction after a synthetic persisted `pageshow`. This is not a real
bfcache navigation or a physical touch-device test.

## T038 print and PDF

`node components/molecules/Accordion/__tests__/print-check.mjs` passed print
CSS and unchanged screen-state checks in Chromium, Firefox and WebKit. The
checks include open and closed panels, author-hidden content, default and
replacement icons, and both icon-hiding settings. These are emulated print
media checks, not physical printer results.

Chromium generated `/private/tmp/accordion-print-check.pdf`. macOS PDFKit
extracted the expected text and confirmed that author-hidden text was absent.
The rendered page `/private/tmp/accordion-print-page-1.png` was visually
inspected: both default chevrons point up, both replacement chevrons point
left (their rotated direction), and the hidden icons do not appear. Firefox
and WebKit PDF output and physical printing remain unverified because this
environment provides no PDF generation for those engines or configured printer.

## T042 final Storybook and coordinate interaction

The complete Accordion Storybook run passed 14 stories in each engine. The
presentation play exercises pointer, Enter and Space for each size and variant;
each table cell means all three inputs passed opening and closing.

| Engine   | small divided / outlined / filled | medium divided / outlined / filled | large divided / outlined / filled |
| -------- | --------------------------------- | ---------------------------------- | --------------------------------- |
| Chromium | PASS / PASS / PASS                | PASS / PASS / PASS                 | PASS / PASS / PASS                |
| Firefox  | PASS / PASS / PASS                | PASS / PASS / PASS                 | PASS / PASS / PASS                |
| WebKit   | PASS / PASS / PASS                | PASS / PASS / PASS                 | PASS / PASS / PASS                |

In all three engines the repeated-motion play observed both reversals during
active animation and checked the final state after manually invoking the
cancelled animations' saved completion handlers. The focus-during-motion play
also passed; it does not evaluate WCAG 2.4.11. The final coordinate script
passed pointer and emulated touch for content, icon and padding in all three
engines. No physical touch device was tested.

## T043 320px presentation

`node components/molecules/Accordion/__tests__/presentation-check.mjs` passed
all nine size/variant combinations in each engine at a 320 CSS px viewport.
Light and dark themes and emulated forced colors were checked separately;
header text contrast was at least 4.5:1 for the tested colors. The long header
wrapped without horizontal overflow and the long body remained visible. The
test uses a theme-colored story background because Storybook otherwise fixes
its own background to light. Forced colors were emulated, not checked with an
actual operating-system high-contrast theme.

| Engine   | Light: 9 combinations | Dark: 9 combinations | Forced colors: 9 combinations |
| -------- | --------------------- | -------------------- | ----------------------------- |
| Chromium | PASS                  | PASS                 | PASS                          |
| Firefox  | PASS                  | PASS                 | PASS                          |
| WebKit   | PASS                  | PASS                 | PASS                          |

## T044 image and viewport layout

`node components/molecules/Accordion/__tests__/layout-check.mjs` intercepted
and delayed the actual local SVG request, verified successful image loading
and content height growth, and separately changed the browser viewport from
800 to 360 CSS px. Each case checked the final open and closed states, header
state, and, when open, adequate content height and absence of clipping or an
internal vertical scrollbar.

| Engine   | Image: open / closed | Viewport: open / closed |
| -------- | -------------------- | ----------------------- |
| Chromium | PASS / PASS          | PASS / PASS             |
| Firefox  | PASS / PASS          | PASS / PASS             |
| WebKit   | PASS / PASS          | PASS / PASS             |

The final isolated Hexo regression passed again in Chromium with JavaScript
disabled, the UI bundle blocked, and normal explicit manager initialization.
The final print script passed print-media checks in all three engines, and its
Chromium PDF text and rasterized page were inspected again. The physical printer
and Firefox/WebKit PDF limitations recorded under T038 still apply.

## T045 actual browser products and screen readers

`node components/molecules/Accordion/__tests__/product-check.mjs` ran the
installed Google Chrome 158.0.8127.108 product in an isolated headless session.
It verified native invalid-field processing, no automatic opening of the closed
panel, and an explicit toggle. This is a product run, separate from the bundled
Playwright Chromium engine, but it is not an interactive desktop or screen
reader test. Installed Firefox and Safari products were not interactively
tested; Playwright Firefox and WebKit results above are engine results only.
VoiceOver and other screen reader combinations remain unverified because an
interactive assistive-technology session was not available for this run.

## T047 form and browser find

The Chrome product headless check observed the native `invalid` event for a
required field inside a closed panel and confirmed that the Accordion did not
automatically open it. The browser's native find UI for open and closed panel
text remains unverified: headless DOM search is not a substitute for the
product's interactive find interface. Other browser products and form UI
behavior remain unverified. The `FormAndSearch` story supplies two pairs for
follow-up interactive testing.

## T046 WCAG 2.1/2.2 A and AA assessment

Reference: [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/) and
[WCAG 2.1](https://www.w3.org/TR/WCAG21/). This is an assessment of the
Accordion component and supplied fixtures, not a conformance claim for a page
or site. “Partial” means the evidence is narrower than the complete criterion;
content supplied by an author and assistive-technology behavior still need
assessment in their actual page context. WCAG 2.2 AA overall conformance is
unverified. Per the agreed scope, 2.4.11 is not evaluated.

| Criterion                 | Component assessment and evidence                                                                                                                  |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1.1.1                     | Partial: decorative toggle icons are hidden from assistive technology; author-supplied content needs review.                                       |
| 1.2.1–1.2.5               | Not applicable to the component itself: it supplies no time-based media; authors may supply such content.                                          |
| 1.3.1                     | Partial: button/panel ID, heading and state markup tested; screen reader verification remains open.                                                |
| 1.3.2                     | Partial: DOM order and focus order tested; author content and assistive technology remain unverified.                                              |
| 1.3.3                     | Not applicable to the component itself: it provides no instruction based only on sensory characteristics.                                          |
| 1.3.4                     | Unverified: physical-device orientation and page context were not tested.                                                                          |
| 1.3.5                     | Not applicable to the component itself: it defines no personal-information input fields.                                                           |
| 1.4.1                     | Partial: state is exposed by `aria-expanded` and icon direction as well as color; assistive-technology behavior remains open.                      |
| 1.4.2                     | Not applicable to the component itself: it plays no audio.                                                                                         |
| 1.4.3                     | Partial: tested header text in nine combinations at 320px in light, dark and emulated forced colors exceeded 4.5:1; author content is not covered. |
| 1.4.4                     | Unverified: 200% text-only resize was not separately evaluated.                                                                                    |
| 1.4.5                     | Not applicable to component-provided UI: it uses text and vector icons, not images of text.                                                        |
| 1.4.10                    | Partial: 320px viewport and long header/body were tested; 400% zoom and arbitrary author content remain unverified.                                |
| 1.4.11                    | Unverified: all required non-text boundaries and focus indicators have not been measured in every state.                                           |
| 1.4.12                    | Unverified: user text-spacing overrides have not been assessed.                                                                                    |
| 1.4.13                    | Not applicable to the component itself: hover and focus do not create additional content.                                                          |
| 2.1.1                     | Partial: Enter, Space, arrows, Home and End passed automated engine tests; real assistive environments remain unverified.                          |
| 2.1.2                     | Partial: tested tab and arrow navigation did not trap focus; page and author content require review.                                               |
| 2.1.4                     | Not applicable: no character-only shortcut is provided.                                                                                            |
| 2.2.1, 2.2.2              | Not applicable to the component itself: operation does not impose a time limit or persistent automatic movement.                                   |
| 2.3.1                     | Not applicable to the component itself: it provides no flashing content.                                                                           |
| 2.4.1, 2.4.2              | Page responsibilities: bypass blocks and page title are outside the component.                                                                     |
| 2.4.3                     | Partial: closed-panel tab exclusion and focus return were tested in engines; page and assistive-technology order remain unverified.                |
| 2.4.4, 2.4.5              | Page/author responsibilities: link purpose and multiple navigation ways are outside the component.                                                 |
| 2.4.6                     | Partial: heading level and accessible names are supported; authors supply meaningful headings and labels.                                          |
| 2.4.7                     | Partial: keyboard focus-visible styling was checked in engines; all real-device conditions remain unverified.                                      |
| 2.4.11                    | Not evaluated by explicit scope decision; this prevents a WCAG 2.2 AA conformance conclusion.                                                      |
| 2.5.1                     | Not applicable: no multipoint or path-based gesture is required.                                                                                   |
| 2.5.2                     | Unverified: pointer cancellation was not independently assessed across actual devices.                                                             |
| 2.5.3                     | Partial: text and named icon-only header names were tested; authors provide the visible label and accessible name.                                 |
| 2.5.4                     | Not applicable: no device-motion or user-motion activation is required.                                                                            |
| 2.5.7                     | Not applicable: no dragging movement is required.                                                                                                  |
| 2.5.8                     | Partial: the tested default 16px-root sizes exceed 24 CSS px in height; all root sizes and spacing exceptions were not evaluated.                  |
| 3.1.1, 3.1.2              | Page/author responsibilities: language of the page and authored content are outside the component.                                                 |
| 3.2.1                     | Partial: focusing during an animation did not toggle or replace the component; full page context is unverified.                                    |
| 3.2.2                     | Not applicable to the toggle itself: content is changed by explicit button activation; authored inputs require page review.                        |
| 3.2.3, 3.2.4, 3.2.6       | Page responsibilities: consistency across pages and help placement require a complete site.                                                        |
| 3.3.1–3.3.4, 3.3.7, 3.3.8 | Page/author responsibilities: the component provides no own data-entry, error, authentication or submission flow.                                  |
| 4.1.1                     | WCAG 2.1 only: unverified; a full-page parsing/HTML validation was not performed. Removed from WCAG 2.2.                                           |
| 4.1.2                     | Partial: button names, role, state and panel relationship tested in markup and engines; screen reader combinations remain unverified.              |
| 4.1.3                     | Not applicable to the component itself: it does not generate status messages.                                                                      |

## T048 quality gates

| Command                                                                           | Result                                                                                                                                                                                                                                       |
| --------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm test`                                                                        | PASS: 397 tests in 45 files.                                                                                                                                                                                                                 |
| `npm run test:unit:coverage`                                                      | PASS: Accordion statements 95.57%, branches 91.45%, functions 100%, lines 97.37%.                                                                                                                                                            |
| `npm run typecheck`                                                               | PASS.                                                                                                                                                                                                                                        |
| `npm run build-storybook -- --output-dir /private/tmp/carpediem-storybook-FFhcCx` | PASS; existing `storybook-static` was not overwritten. Build emitted font-resolution and large-chunk warnings.                                                                                                                               |
| `./node_modules/.bin/vitest run --project storybook`                              | PASS: 264 tests in 42 engine-specific files across Chromium, Firefox and WebKit.                                                                                                                                                             |
| `npm run lint`                                                                    | FAIL: ESLint and Stylelint pass, but Prettier reports existing formatting in `components/atoms/Icon/__tests__/index.test.tsx` and `components/atoms/Slider/slider.ui.ts`. These unrelated files were preserved; standalone typecheck passes. |

An earlier full Storybook run passed its tests but exited nonzero because macOS
created an ACL-protected `Documents` directory inside Firefox's temporary home.
Precreating the directory and allowing cleanup retries resolved the final run;
the two temporary directories from the failed runs were removed.

## Success-criterion status

- SC-001: Partial. Structure, initial state and group automation passed; not every
  invalid configuration was independently exercised through a Hexo process.
- SC-002: Partial. Engine pointer, emulated touch and keyboard cases passed;
  physical touch and actual screen reader combinations remain unverified.
- SC-003: Partial. All nine combinations passed the specified input matrix and
  tested 320px color cases; some individual visual and non-text contrast details
  remain unverified in the traceability record.
- SC-004: Partial. Reversal and immediate-state cases passed automated tests;
  actual OS reduced-motion changes and genuinely delayed initialization remain
  unverified.
- SC-005: Partial. Automated accessible-name and state checks passed for text
  and named icon-only headers; actual screen reader output remains unverified.
