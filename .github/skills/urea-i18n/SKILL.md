---
name: urea-i18n
description: Add or change translated text in a Urea front-end (Spanish, Portuguese, English) with react-i18next. Use whenever a user-facing string, validation message, error or label is added, or a language/namespace is added.
---

# Translations (es / pt / en)

Files: `src/i18n/locales/{es,pt,en}/<namespace>.json`. Spanish is the reference language.

## Add text

1. Add the key to **all three** languages with the same path. Never leave one empty.
2. Use it:

   ```tsx
   const { t } = useTranslation('auth'); // namespace
   t('fields.email.label');
   t('home:greeting', { name }); // other namespace, with interpolation
   ```

3. Keys are type-checked against Spanish (`src/i18n/i18next.d.ts`), so typos fail `npm run typecheck`.
4. Run `npm run i18n:check`; it lists missing and extra keys per language.

## Add a namespace

1. Create `<ns>.json` in the three language folders.
2. Import them in `src/i18n/resources.ts`.
3. Add the name to `NAMESPACES` in `src/i18n/languages.ts`.

## Add a language

1. Add the code to `SUPPORTED_LANGUAGES` (`src/i18n/languages.ts`), a `locales/<lang>/` folder with every namespace, and the entry in `resources.ts`.
2. Add `language.<lang>` (its own native name) to every `common.json`.

## Rules

- Never hard-code visible text, `aria-label`, `placeholder`, or `title`.
- Schemas and services return **keys** (`'validation.emailRequired'`, error `code`s); the component translates them. This keeps logic language-agnostic and testable.
- Use interpolation (`{{name}}`) instead of concatenating strings; use i18next plurals for counts.
- Language is detected from `localStorage` (`urea.lang`) then the browser; regional codes (`pt-BR`) map to the base language; fallback is Spanish.
- Tests run in English: `renderWithProviders` sets it in `src/test/setup.ts`.
