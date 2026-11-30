---
name: urea-theming
description: Style UI in a Urea front-end using the design tokens, light/dark themes and Urea brand palette (navy, electric blue, silver). Use when creating or changing components, colors, spacing, or when adding dark/light support or a new token.
---

# Design tokens and themes

Single source of truth: `src/theme/tokens.css`. Palette derives from the logo: deep navy
background, electric blue glow, silver. Dark is the default; light keeps the same hue family.

## Using tokens

```css
.card {
  background: var(--color-surface);
  color: var(--color-text);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  padding: var(--space-5);
}
```

| Group  | Tokens                                                                                                                                                                          |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Color  | `--color-bg`, `-surface`, `-surface-raised`, `-border`, `-text`, `-text-muted`, `-primary`, `-primary-hover`, `-on-primary`, `-focus`, `-danger`, `-danger-surface`, `-success` |
| Space  | `--space-1` … `--space-8` (4px base)                                                                                                                                            |
| Shape  | `--radius-sm/md/lg`, `--control-height` (48px)                                                                                                                                  |
| Type   | `--font-sans`, `--text-xs` … `--text-2xl`                                                                                                                                       |
| Motion | `--transition`                                                                                                                                                                  |

## Rules

- **No raw colors** (`#fff`, `rgb()`) in components. Add a token for both themes in `tokens.css` instead.
- When adding a color token, define it under `:root[data-theme='dark']` **and** `:root[data-theme='light']` and check contrast: text ≥ 4.5:1, large text and UI borders ≥ 3:1.
- Text on `--color-primary` must use `--color-on-primary` (it differs per theme).
- Use CSS Modules (`X.module.css`), one per component. Reuse `src/shared/components` (Button, TextField, Checkbox, Alert, Logo, ThemeToggle, LanguageSwitcher).
- Theme is applied through `data-theme` on `<html>` by `ThemeProvider` (`light | dark | system`, stored in `urea.theme`). An inline script in `index.html` sets it before paint; keep it in sync if the storage key changes.
- Always check both themes and widths from 320px up.

## Accessibility and mobile

- Controls ≥ 44px; always a visible `:focus-visible` ring; respect `prefers-reduced-motion`.
- Inputs use ≥ 16px font (prevents iOS zoom). Add `env(safe-area-inset-*)` padding on full-screen layouts.
- Use `100dvh`, not `100vh`.
- Logo is shown as a rounded badge because the source image has a dark background; do not place it directly on a light surface without the badge.
