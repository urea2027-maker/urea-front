import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AppRoutes } from '@/app/AppRoutes';
import { MOCK_PASSWORD, MOCK_USERS } from '@/features/auth/services/mockAuthService';
import { sessionStore } from '@/features/auth/state/sessionStore';
import { renderWithProviders } from '@/test/renderWithProviders';

const PANEL_TITLES = {
  admin: 'Admin panel',
  driver: 'Driver panel',
  maintenance: 'Maintenance panel',
} as const;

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

      expect(await screen.findByRole('heading', { name: `Hello, ${name}` })).toBeInTheDocument();
      expect(screen.getByText(PANEL_TITLES[role])).toBeInTheDocument();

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
        expect(screen.getByText(PANEL_TITLES[role])).toBeInTheDocument();
        unmount();
      }
    },
  );

  it.each([
    ['driver', '/admin', 'Driver panel'],
    ['driver', '/maintenance', 'Driver panel'],
    ['maintenance', '/admin', 'Maintenance panel'],
    ['maintenance', '/driver', 'Maintenance panel'],
    ['admin', '/driver', 'Admin panel'],
    ['admin', '/maintenance', 'Admin panel'],
  ] as const)('keeps the %s out of %s', (role, route, ownPanel) => {
    sessionStore.save({ token: 't', user: MOCK_USERS[role] }, false);
    renderWithProviders(<AppRoutes />, { route });
    expect(screen.getByText(ownPanel)).toBeInTheDocument();
  });

  it('shows a not-found page for unknown routes', async () => {
    renderWithProviders(<AppRoutes />, { route: '/nope' });
    await waitFor(() =>
      expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument(),
    );
  });
});
