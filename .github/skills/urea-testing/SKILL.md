---
name: urea-testing
description: Write unit and component tests for a Urea front-end with Vitest and Testing Library, including translations, theme, auth and routing helpers. Use when adding or fixing tests, or before finishing any feature.
---

# Testing

Stack: Vitest (jsdom, globals) + Testing Library + user-event. Setup: `src/test/setup.ts`.

## Commands

```bash
npm test                 # run once
npm run test:watch       # watch mode
npm run test:coverage    # v8 coverage report
```

## Helpers

- `renderWithProviders(ui, { route, authService })` (`src/test/renderWithProviders.tsx`): real i18n, theme, auth and a `MemoryRouter`. Defaults to a mock auth service with no delay.
- `setSystemDark(true|false)` (`src/test/matchMedia.ts`): simulates the OS theme; wrap in `act()`.
- Tests run with language `en` and clean storage before each test.

## Conventions

- Co-locate: `Thing.tsx` → `Thing.test.tsx`.
- Query like a user: `getByRole`, `getByLabelText`, `findByText`. Avoid test ids and CSS selectors.
- Use `userEvent.setup()` and `await` every interaction.
- Fake services by implementing the interface (`const service: AuthService = { login: vi.fn() }`), not by mocking modules.
- Mock `fetch` with `vi.stubGlobal` and restore with `vi.unstubAllGlobals()` in `afterEach`.

## What every feature must cover

1. Schema validation (valid, each invalid case).
2. Service adapters, including error mapping.
3. The main user flow and each error state shown to the user.
4. Loading state prevents duplicate submissions.
5. Route protection, if the feature adds routes.
6. Accessible names/errors (`toBeInvalid`, `toHaveAccessibleDescription`).
7. Translations stay in sync (already covered by `src/i18n/i18n.test.tsx` and `npm run i18n:check`).
