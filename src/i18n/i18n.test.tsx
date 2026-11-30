import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LanguageSwitcher } from '@/shared/components';
import { LoginForm } from '@/features/auth/components/LoginForm';
import i18n from '@/i18n';
import { SUPPORTED_LANGUAGES } from '@/i18n/languages';
import { resources } from '@/i18n/resources';
import { renderWithProviders } from '@/test/renderWithProviders';
import { vi } from 'vitest';

/** Flattens nested JSON into dot-separated keys. */
function keysOf(obj: Record<string, unknown>, prefix = ''): string[] {
  return Object.entries(obj).flatMap(([key, value]) =>
    typeof value === 'object' && value !== null
      ? keysOf(value as Record<string, unknown>, `${prefix}${key}.`)
      : [`${prefix}${key}`],
  );
}

describe('translations', () => {
  it('supports Spanish, Portuguese and English', () => {
    expect([...SUPPORTED_LANGUAGES].sort()).toEqual(['en', 'es', 'pt']);
  });

  it.each(SUPPORTED_LANGUAGES)('"%s" has exactly the same keys as Spanish', (lang) => {
    for (const ns of Object.keys(resources.es) as Array<keyof typeof resources.es>) {
      expect(keysOf(resources[lang][ns]).sort()).toEqual(keysOf(resources.es[ns]).sort());
    }
  });

  it.each(SUPPORTED_LANGUAGES)('"%s" has no empty values', (lang) => {
    for (const ns of Object.values(resources[lang])) {
      for (const key of keysOf(ns)) {
        const value = key.split('.').reduce<unknown>((acc, part) => (acc as never)[part], ns);
        expect(String(value).trim(), key).not.toBe('');
      }
    }
  });

  it('maps regional variants such as pt-BR to the base language', async () => {
    await i18n.changeLanguage('pt-BR');
    expect(i18n.t('auth:submit')).toBe('Entrar');
  });

  it('falls back to Spanish for unsupported languages', async () => {
    await i18n.changeLanguage('fr');
    expect(i18n.t('auth:submit')).toBe('Iniciar sesión');
  });
});

describe('<LanguageSwitcher />', () => {
  it('changes the UI language live and persists it', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <>
        <LanguageSwitcher />
        <LoginForm onSuccess={vi.fn()} />
      </>,
    );
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Language'), 'pt');
    expect(await screen.findByRole('button', { name: 'Entrar' })).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Idioma'), 'es');
    expect(await screen.findByRole('button', { name: 'Iniciar sesión' })).toBeInTheDocument();
    expect(window.localStorage.getItem('urea.lang')).toBe('es');
  });
});
