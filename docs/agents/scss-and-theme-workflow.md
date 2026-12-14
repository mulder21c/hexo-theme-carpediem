# SCSS and Theme Workflow

## Scope

These rules apply to first-party component, layout, and global theme styles. The selector rules also apply to first-party `*.css`, `*.sass`, and `*.less` files; generated and third-party files are outside their scope.

## CSS Modules and class naming

- Use one BEM block per module (`block`, `block__element`, `block--modifier`,`block__element--modifier`,), nested with Sass `&` from the block root.
- Strings passed to `classNames.bind(styles)` in TSX must match the class selectors defined in that module stylesheet.

## Attribute Selectors and Runtime Styling

- Do not use any `data-*` attribute in stylesheet selectors, including selectors nested in `:is()`, `:not()`, or `:has()`. Do not use `attr()` to derive style values from `data-*` attributes.
- Express static appearance with CSS Modules classes. For runtime-only values such as position or animation, use inline styles or CSS custom properties. Follow the restrictions on runtime `classList` usage in [Client-Side Interaction](./client-side-interaction.md).
- Native and ARIA state may drive styling when the attributes express their actual semantics. Never add or change ARIA solely as a styling hook.
- JavaScript may use bootstrap `data-*` attributes for initialization-only DOM discovery as specified in [Client-Side Interaction](./client-side-interaction.md); this does not permit their use in stylesheets.
- Ensure the intended initial appearance works in SSR output without JavaScript and remains correct after bootstrap attributes are removed.

## Color Token Source of Truth

- Define raw color scales/tokens in `source/css/modules/_variables.scss` (`$colors` map).
- Define semantic CSS variables in `source/css/base/_theme.scss` (`:root` and theme media queries).
- Component and layout styles must consume colors via CSS custom properties (`var(--...)`), not raw color literals.

## Color Addition Gate (Mandatory)

- If a required color is not already defined, do not invent or approximate a new color.
- Stop implementation and ask the user which color to add before editing the color system.

## Required Workflow for New Colors

When introducing a new color usage, follow this order:

1. Confirm the target color with the user if the color is not already defined.
2. Add or update the base token in `source/css/modules/_variables.scss`.
3. Generate the color scale so that lightness is evenly distributed from:
   - `0: #ffffff` (anchor only, do not store in `$colors`)
   - `1000: #000000` (anchor only, do not store in `$colors`)
   - `500`: base/reference color
4. Store only `50` through `950` in the `$colors` map (`0` and `1000` must not be included).
5. Expose the new palette values as semantic CSS variables in `source/css/base/_theme.scss`.
6. If needed, provide dark/high-contrast overrides in `_theme.scss` media query blocks.
7. Use only `var(--semantic-token)` in component/layout `index.module.scss`.

## Prohibited in Component/Layout SCSS

- Direct hex/rgb/hsl color literals (for example `#fff`, `rgb(...)`, `hsl(...)`).
- Direct use of Sass color helpers such as `color(...)` in component/layout module styles.
- Defining component-local hardcoded theme colors that bypass `_theme.scss`.
- Adding a new palette to `$colors` without explicit user confirmation of the base color.
- Including `0` or `1000` keys in the `$colors` map.

## Preferred Naming

- Use semantic names (for example `--btn-surface-primary`, `--text-primary`) rather than palette names in component styles.
- Keep component modules responsible for state/layout composition, while theme files own color values.
