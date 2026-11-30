# Urea Front Constitution

## Core Principles

### I. Spec-Driven Development (NON-NEGOTIABLE)

Every feature starts as a specification in `specs/NNN-feature-name/` and follows the Spec Kit flow:
`/speckit-specify` → `/speckit-clarify` (if needed) → `/speckit-plan` → `/speckit-tasks` →
`/speckit-implement`. Code that is not traceable to a requirement (FR-xxx) in a spec does not get
merged. If reality diverges from the spec, update the spec first.

### II. Feature-First, Scalable Architecture

Code is organized by feature under `src/features/<name>/`, each with its own components, pages,
services, state, schemas, and tests. A feature exposes a public API only through its `index.ts`;
other features import from there, never from its internals. Code used by two or more features moves
to `src/shared/`. `src/app/` only composes providers and routes. No circular dependencies between
features.

### III. Test-First for Behavior

Every feature ships with unit tests (Vitest + Testing Library) covering validation, error states,
and the main user flow. Tests query by accessible role/label, not implementation details. `npm test`,
`npm run lint`, `npm run typecheck`, and `npm run i18n:check` must pass before a PR is merged.

### IV. Internationalization by Default

No user-facing string is hard-coded. Spanish (`es`), Portuguese (`pt`) and English (`en`) are
mandatory and must contain exactly the same keys (`npm run i18n:check` enforces it). Spanish is the
reference language. Validation and error messages travel as i18n keys, never as final text.

### V. Design Tokens, Light and Dark

Components style themselves only with the CSS variables in `src/theme/tokens.css`; raw colors are
forbidden outside that file. Every screen must work in light and dark mode and meet WCAG AA contrast.
Interactive controls are at least 44px, labelled, and keyboard accessible.

### VI. Web App First, Store-Ready

The product is a responsive PWA that must also run inside a Capacitor shell for Android and iOS.
Therefore: no reliance on browser-only features without a fallback, safe-area insets respected,
inputs use a 16px minimum font, storage access is wrapped (`src/shared/lib/storage.ts`), and the
build is a static bundle deployable to S3.

### VII. Simplicity

Prefer the platform and small, typed modules over libraries and abstractions. Add a dependency only
when it removes real complexity, and note the reason in the plan.

## Technology Constraints

- React 19, TypeScript (strict), Vite, React Router, react-i18next, react-hook-form + zod.
- Styling with CSS Modules and design tokens; no CSS-in-JS runtime.
- Auth sits behind the `AuthService` interface; the backend (`urea-back`) is connected by adding an
  adapter, never by calling `fetch` from components.
- Secrets never live in the repo. Deployment uses GitHub OIDC to AWS (no long-lived keys).

## Development Workflow

- Branches and commits follow the team's process; this project's tooling never commits or pushes on
  its own.
- Every PR links the spec it implements, includes tests, and keeps `main` deployable.
- Reusable agent skills live in `.github/skills/urea-*` and are kept generic so they can be copied to
  other Urea front-ends.

## Governance

This constitution supersedes other practices. Amendments require a PR that explains the change and
updates affected specs, templates, and skills. Reviewers verify compliance with these principles;
any complexity beyond them must be justified in the plan.

**Version**: 1.0.0 | **Ratified**: 2026-11-29 | **Last Amended**: 2026-11-29
