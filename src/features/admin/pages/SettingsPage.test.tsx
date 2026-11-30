import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import i18n from '@/i18n';
import { renderAdmin } from '@/test/renderAdmin';

describe('Settings', () => {
  it('is reached from the menu and holds the language and theme', async () => {
    const user = userEvent.setup();
    renderAdmin();
    await user.click(await screen.findByRole('link', { name: 'Settings' }));

    expect(screen.getByRole('heading', { level: 1, name: 'Settings' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Settings' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('combobox', { name: 'Language' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Theme' })).toBeInTheDocument();
  });

  it('changes the theme and the language', async () => {
    const user = userEvent.setup();
    renderAdmin({ route: '/admin/settings' });

    const theme = await screen.findByRole('group', { name: 'Theme' });
    await user.click(within(theme).getByRole('button', { name: 'Light' }));
    expect(document.documentElement.dataset.theme).toBe('light');

    await user.selectOptions(screen.getByRole('combobox', { name: 'Language' }), 'es');
    expect(await screen.findByRole('heading', { level: 1, name: 'Configuración' })).toBeVisible();
    await i18n.changeLanguage('en');
  });

  it('sends unknown admin paths to the Control Panel', async () => {
    renderAdmin({ route: '/admin/nope' });
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Control Panel' }),
    ).toBeInTheDocument();
  });
});
