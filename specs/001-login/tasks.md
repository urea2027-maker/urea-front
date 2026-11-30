# Tasks: Login

**Input**: `specs/001-login/` (spec.md, plan.md, contracts/auth-api.md)

**Tests**: Requested by the constitution; included per story.

## Phase 1: Setup

- [x] T001 Initialize Vite + React + TypeScript project (`package.json`, `tsconfig*.json`, `vite.config.ts`)
- [x] T002 [P] Configure ESLint, Prettier, Vitest, Testing Library (`eslint.config.js`, `.prettierrc.json`, `src/test/setup.ts`)
- [x] T003 [P] Initialize Spec Kit with Copilot integration (`.specify/`, `.github/skills/speckit-*`)
- [x] T004 [P] Add PWA manifest/service worker and Capacitor config (`vite.config.ts`, `capacitor.config.ts`)
- [x] T005 [P] Generate icons from the brand logo (`scripts/generate_icons.py`, `public/icons/`)

## Phase 2: Foundation

- [x] T006 Design tokens and global styles for light/dark (`src/theme/tokens.css`, `global.css`)
- [x] T007 ThemeProvider with light/dark/system and no flash (`src/theme/`, `index.html`)
- [x] T008 i18n setup with es/pt/en and typed keys (`src/i18n/`)
- [x] T009 Shared UI components (`src/shared/components/`)
- [x] T010 Storage wrapper (`src/shared/lib/storage.ts`)

## Phase 3: US1 + US2 - Sign in with validation (P1)

- [x] T011 [P] Zod schema with i18n-key messages (`features/auth/schemas/loginSchema.ts`) + test
- [x] T012 [P] `AuthService` contract, mock and HTTP adapters (`features/auth/services/`) + tests
- [x] T013 Session store and `AuthProvider` (`features/auth/state/`) + test
- [x] T014 `LoginForm` with error states and password toggle (`features/auth/components/`) + test
- [x] T015 `LoginPage` with brand panel (`features/auth/pages/`)
- [x] T016 Route guards, home and 404 pages, route table (`features/auth/components/RouteGuards.tsx`, `features/home/`, `app/`) + test

## Phase 4: US3 - Language (P2)

- [x] T017 Language switcher and persistence (`shared/components/LanguageSwitcher`) + test
- [x] T018 Translation parity script and test (`scripts/check-i18n.mjs`, `i18n/i18n.test.tsx`)

## Phase 5: US4 - Theme (P2)

- [x] T019 Theme toggle and tests (`shared/components/ThemeToggle`, `theme/ThemeProvider.test.tsx`)

## Phase 6: US5 - Remember me (P3)

- [x] T020 Session persistence by choice (`state/sessionStore.ts`) + tests

## Phase 7: Delivery

- [x] T021 CI workflow: lint, typecheck, i18n, tests, build (`.github/workflows/ci.yml`)
- [x] T022 Deploy workflow to S3 with OIDC (`.github/workflows/deploy.yml`, `docs/aws-deploy.md`)
- [x] T023 Reusable Urea skills (`.github/skills/urea-*`)

## Follow-ups (not in this feature)

- [ ] T024 Connect to the real `urea-back` login and agree the contract
- [ ] T025 Decide token storage for production (`httpOnly` cookie vs. secure native storage)
- [ ] T026 Add Android and iOS platforms with Capacitor and prepare store assets
- [ ] T027 Password recovery (new spec)
