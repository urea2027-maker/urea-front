import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AppRoutes } from '@/app/AppRoutes';
import { MOCK_PASSWORD, MOCK_USERS } from '@/features/auth/services/mockAuthService';
import { sessionStore } from '@/features/auth/state/sessionStore';
import { renderWithProviders } from '@/test/renderWithProviders';

const PANEL_TITLES = {
  admin: 'Control Panel',
  driver: 'Driver panel',
  maintenance: 'Maintenance panel',
} as const;

/** The admin has its own Control Panel page; the other roles get a placeholder panel. */
const expectPanelOf = (role: keyof typeof PANEL_TITLES) =>
  role === 'admin'
    ? expect(screen.getByRole('heading', { level: 1, name: 'Control Panel' })).toBeInTheDocument()
    : expect(screen.getByText(PANEL_TITLES[role])).toBeInTheDocument();

describe('routing and auth flow', () => {
  it('redirects anonymous users from / to the login page', () => {
    renderWithProviders(<AppRoutes />, { route: '/' });
    expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
  });

  it('redirects anonymous users from a panel to the login page', () => {
    renderWithProviders(<AppRoutes />, { route: '/admin' });
    expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
  });

  it('shows the login page at /login', () => {
    renderWithProviders(<AppRoutes />, { route: '/login' });
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
  });

  it.each(Object.values(MOCK_USERS))(
    'takes the $role to their own panel after signing in, and back to login after signing out',
    async ({ email, name, role }) => {
      const user = userEvent.setup();
      renderWithProviders(<AppRoutes />, { route: '/login' });

      await user.type(screen.getByLabelText('Email'), email);
      await user.type(screen.getByLabelText('Password'), MOCK_PASSWORD);
      await user.click(screen.getByRole('button', { name: 'Sign in' }));

      if (role === 'admin') {
        expect(
          await screen.findByRole('heading', { level: 1, name: 'Control Panel' }),
        ).toBeInTheDocument();
        expect(screen.getByText(name)).toBeInTheDocument();
      } else {
        expect(await screen.findByRole('heading', { name: `Hello, ${name}` })).toBeInTheDocument();
        expectPanelOf(role);
      }

      await user.click(screen.getByRole('button', { name: 'Sign out' }));
      expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
      expect(sessionStore.load()).toBeNull();
    },
  );

  it.each(Object.values(MOCK_USERS))(
    'sends the $role from / and /login to their own panel',
    ({ role }) => {
      sessionStore.save({ token: 't', user: MOCK_USERS[role] }, false);

      for (const route of ['/', '/login']) {
        const { unmount } = renderWithProviders(<AppRoutes />, { route });
        expectPanelOf(role);
        unmount();
      }
    },
  );

  it.each([
    ['driver', '/admin'],
    ['driver', '/maintenance'],
    ['maintenance', '/admin'],
    ['maintenance', '/driver'],
    ['admin', '/driver'],
    ['admin', '/maintenance'],
  ] as const)('keeps the %s out of %s', (role, route) => {
    sessionStore.save({ token: 't', user: MOCK_USERS[role] }, false);
    renderWithProviders(<AppRoutes />, { route });
    expectPanelOf(role);
  });

  it('shows a not-found page for unknown routes', async () => {
    renderWithProviders(<AppRoutes />, { route: '/nope' });
    await waitFor(() =>
      expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument(),
    );
  });
});
