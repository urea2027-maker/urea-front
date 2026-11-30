---
name: urea-feature-scaffold
description: Create a new feature module in a Urea React front-end following the feature-first architecture (components, pages, services, state, schemas, tests, public API). Use when adding a new screen, flow or domain area.
---

# Create a Urea feature

Reference implementation: `src/features/auth`.

## Steps

1. **Spec first.** If `specs/NNN-name/` does not exist, run the `urea-sdd-workflow` skill.
2. **Create the folder** `src/features/<name>/` with only what you need:

   ```text
   <name>/
   ├── components/   # UI used only by this feature (+ *.module.css)
   ├── pages/        # route-level components
   ├── services/     # <Name>Service interface + adapters (mock / http)
   ├── schemas/      # zod schemas; messages are i18n keys
   ├── state/        # context/provider + hook, if state is shared
   ├── types.ts
   └── index.ts      # PUBLIC API: the only file other features may import
   ```

3. **Depend on an interface, not on `fetch`.** Components call a hook; the hook uses a service
   interface; `services/index.ts` picks the adapter from `src/config/env.ts`.
4. **Style with tokens** (see `urea-theming`). Reuse `src/shared/components` before creating UI.
5. **Translate** every string (see `urea-i18n`): add a namespace `<name>` in es/pt/en.
6. **Register routes** in `src/app/AppRoutes.tsx`; wrap private ones with `ProtectedRoute`.
7. **Test** (see `urea-testing`).
8. **Validate**: `npm run lint && npm run typecheck && npm run i18n:check && npm test`.

## Rules

- Other features import from `@/features/<name>` (the `index.ts`), never from its internals.
- Code needed by two features moves to `src/shared/`.
- Context/provider files are split (`xContext.ts`, `XProvider.tsx`, `useX.ts`) to keep React Fast
  Refresh and the ESLint rule `react-refresh/only-export-components` happy.
- No feature imports `app/`.
