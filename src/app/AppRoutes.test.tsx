import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AppRoutes } from '@/app/AppRoutes';
import { MOCK_CREDENTIALS } from '@/features/auth/services/mockAuthService';
import { sessionStore } from '@/features/auth/state/sessionStore';
import { renderWithProviders } from '@/test/renderWithProviders';

describe('routing and auth flow', () => {
  it('redirects anonymous users from / to the login page', () => {
    renderWithProviders(<AppRoutes />, { route: '/' });
    expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
  });

  it('shows the login page at /login', () => {
    renderWithProviders(<AppRoutes />, { route: '/login' });
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
  });

  it('takes the user to the home page after signing in, and back to login after signing out', async () => {
    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, { route: '/login' });

    await user.type(screen.getByLabelText('Email'), MOCK_CREDENTIALS.email);
    await user.type(screen.getByLabelText('Password'), MOCK_CREDENTIALS.password);
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('heading', { name: 'Hello, Demo Urea' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
    expect(sessionStore.load()).toBeNull();
  });

  it('keeps signed-in users away from /login', () => {
    sessionStore.save({ token: 't', user: { id: '1', name: 'Ana', email: 'ana@urea.com' } }, false);
    renderWithProviders(<AppRoutes />, { route: '/login' });
    expect(screen.getByRole('heading', { name: 'Hello, Ana' })).toBeInTheDocument();
  });

  it('shows a not-found page for unknown routes', async () => {
    renderWithProviders(<AppRoutes />, { route: '/nope' });
    await waitFor(() =>
      expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument(),
    );
  });
});
