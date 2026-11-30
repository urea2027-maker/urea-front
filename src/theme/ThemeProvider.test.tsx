import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { setSystemDark } from '@/test/matchMedia';
import { renderWithProviders } from '@/test/renderWithProviders';
import { ThemeToggle } from '@/shared/components';

const theme = () => document.documentElement.dataset.theme;

describe('theme (light / dark / system)', () => {
  it('follows the system theme by default', () => {
    renderWithProviders(<ThemeToggle />);
    expect(theme()).toBe('light');
    expect(screen.getByRole('button', { name: 'System' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('uses dark when the system prefers dark', () => {
    setSystemDark(true);
    renderWithProviders(<ThemeToggle />);
    expect(theme()).toBe('dark');
  });

  it('reacts to system changes while in system mode', () => {
    renderWithProviders(<ThemeToggle />);
    act(() => setSystemDark(true));
    expect(theme()).toBe('dark');
    act(() => setSystemDark(false));
    expect(theme()).toBe('light');
  });

  it('lets the user force dark and persists the choice', async () => {
    const user = userEvent.setup();
    renderWithProviders(<ThemeToggle />);

    await user.click(screen.getByRole('button', { name: 'Dark' }));

    expect(theme()).toBe('dark');
    expect(window.localStorage.getItem('urea.theme')).toBe('dark');
    expect(screen.getByRole('button', { name: 'Dark' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('a forced theme ignores system changes', async () => {
    const user = userEvent.setup();
    renderWithProviders(<ThemeToggle />);

    await user.click(screen.getByRole('button', { name: 'Light' }));
    act(() => setSystemDark(true));

    expect(theme()).toBe('light');
  });

  it('restores the stored theme on load', () => {
    window.localStorage.setItem('urea.theme', 'dark');
    renderWithProviders(<ThemeToggle />);
    expect(theme()).toBe('dark');
  });

  it('ignores an invalid stored value', () => {
    window.localStorage.setItem('urea.theme', 'neon');
    renderWithProviders(<ThemeToggle />);
    expect(screen.getByRole('button', { name: 'System' })).toHaveAttribute('aria-pressed', 'true');
  });
});
