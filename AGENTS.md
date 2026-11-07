# AGENTS Guidelines

This repository builds a React 19 + TypeScript SSR theme for Hexo blogs.

## Essentials

- For code changes, run `npm run lint` and `npm test` before handoff.
- Non-standard note: `npm run lint` already includes typecheck via `npm run typecheck` (`tsc -p tsconfig.json --noEmit`).
- Keep changes scoped to the request, and never disable checks or commit secrets.

## Detailed Guides

- [Architecture and Project Layout](docs/agents/architecture.md)
- [Commands and Quality Gates](docs/agents/commands-and-quality-gates.md)
- [React SSR and Interaction](docs/agents/react-ssr-and-interaction.md)
- [Client-Side Interaction](docs/agents/client-side-interaction.md)
- [SCSS and Theme Workflow](docs/agents/scss-and-theme-workflow.md)
- [TypeScript and Naming Conventions](docs/agents/typescript-and-naming.md)
- [Testing and Storybook Rules](docs/agents/testing-and-storybook.md)
- [Accessibility Rules](docs/agents/accessibility.md)
- [Linting and Formatting Rules](docs/agents/linting-and-formatting.md)
- [Git Workflow and Safety Rules](docs/agents/git-workflow-and-safety.md)

## Active Technologies

- Node.js 20+ CommonJS for Hexo scripts; TypeScript 5.7+ and React 19.2 for SSR layouts + Hexo extension APIs, existing `terser` 5.44+, React DOM server, Vitest 4 (003-prepair-preferences)
- Theme source file and Hexo static output only; no database or persistent runtime state (003-prepair-preferences)
- Node.js 20+ CommonJS, Hexo 8.1.1 capability-based extension API, existing `terser` 5.44.1, Node `fs`/`path`/`vm`; theme source file and generated static output only with no persistent state (003-prepair-js-minification)

- TypeScript 5.9.3, React/React DOM 19.2.1 JSX, Node.js 20+, ES2020 target + React, React DOM server rendering, classnames, native DOM/Pointer Events/Form APIs; no new runtime dependency (002-slider-component)
- TypeScript 5.x with React 19.x JSX + React 19.x, classnames, feather-icons-react, SCSS Modules, HexoContext logger (001-textfield-component)

## Recent Changes

- 001-textfield-component: Added TypeScript 5.x with React 19.x JSX + React 19.x, classnames, feather-icons-react, SCSS Modules, HexoContext logger
