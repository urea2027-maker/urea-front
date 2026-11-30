# Implementation Plan: Login

**Branch**: `001-login` | **Date**: 2026-11-29 | **Spec**: [spec.md](./spec.md)

## Summary

A feature module `src/features/auth` that renders a branded, trilingual (es/pt/en), themeable login
and protects routes. Authentication goes through an `AuthService` interface with two adapters: an
in-memory mock (default) and an HTTP adapter for `urea-back`.

## Technical Context

**Language/Version**: TypeScript 6 (strict), Node 22+ for tooling

**Primary Dependencies**: React 19, Vite, React Router 7, react-i18next, react-hook-form, zod, vite-plugin-pwa, Capacitor

**Storage**: Browser `localStorage` / `sessionStorage` (session, theme, language), wrapped in `src/shared/lib/storage.ts`

**Testing**: Vitest + Testing Library + jsdom

**Target Platform**: Modern browsers (PWA) and Capacitor shells for Android and iOS

**Project Type**: Single-page web app

**Performance Goals**: Initial JS under 200 KB gzip; first render without theme flash

**Constraints**: Offline-capable shell, 44px touch targets, WCAG AA, no hard-coded strings

**Scale/Scope**: One feature now; structure must scale to dozens of feature modules

## Constitution Check

| Principle             | Status                                                                 |
| --------------------- | ---------------------------------------------------------------------- |
| I. Spec-Driven        | Spec, plan, contract and tasks live in `specs/001-login`               |
| II. Feature-first     | `features/auth` with public `index.ts`; shared UI in `shared/`         |
| III. Test-first       | Unit tests for schema, services, store, form, routing, theme, i18n, UI |
| IV. i18n              | `es`/`pt`/`en` namespaces `common` and `auth`; `i18n:check` script     |
| V. Tokens, light/dark | `src/theme/tokens.css`; both themes tested                             |
| VI. Store-ready       | PWA manifest, Capacitor config, safe-area and 16px inputs              |
| VII. Simplicity       | CSS Modules, no UI kit, no global state library                        |

## Project Structure

### Documentation

```text
specs/001-login/
├── spec.md
├── plan.md
├── tasks.md
└── contracts/auth-api.md
```

### Source Code

```text
src/
├── app/                 # providers + route table (composition only)
├── config/              # typed env access
├── features/
│   ├── auth/            # components, pages, schemas, services, state, tests, index.ts
│   └── home/            # placeholder landing page and 404
├── i18n/                # init, typed resources, locales/{es,pt,en}/{common,auth}.json
├── shared/
│   ├── components/      # Button, TextField, Checkbox, Alert, Logo, ThemeToggle, LanguageSwitcher
│   └── lib/             # storage wrapper
├── theme/               # tokens.css, global.css, ThemeProvider
└── test/                # setup, matchMedia mock, renderWithProviders
```

## Key Decisions

1. **Adapter pattern for auth**: swapping mock for `urea-back` changes one env var, not components.
2. **Validation messages are i18n keys**: the schema is language-agnostic; the form translates.
3. **Theme before paint**: an inline script in `index.html` sets `data-theme` early.
4. **PWA + Capacitor**: one codebase; native platforms are added on demand (`npx cap add`).
5. **Dark default palette** derived from the logo (navy, electric blue, silver); light palette keeps
   the same hue family with AA contrast.
6. **Deployment**: static build to S3 (optionally behind CloudFront) via GitHub Actions with OIDC.

## Complexity Tracking

No constitution violations.
