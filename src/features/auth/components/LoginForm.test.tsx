import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { renderWithProviders } from '@/test/renderWithProviders';
import { AuthError } from '../errors';
import type { AuthService } from '../services';
import { MOCK_CREDENTIALS } from '../services/mockAuthService';
import type { LoginResult, PasswordChangeChallenge, Session } from '../types';
import { LoginForm } from './LoginForm';

async function fillAndSubmit(email: string, password: string) {
  const user = userEvent.setup();
  if (email) await user.type(screen.getByLabelText('Email'), email);
  if (password) await user.type(screen.getByLabelText('Password'), password);
  await user.click(screen.getByRole('button', { name: 'Sign in' }));
  return user;
}

describe('<LoginForm />', () => {
  it('shows required-field errors without calling the API', async () => {
    const service: AuthService = { login: vi.fn(), completeNewPassword: vi.fn() };
    renderWithProviders(<LoginForm onSuccess={vi.fn()} />, { authService: service });

    await fillAndSubmit('', '');

    expect(await screen.findByText('Enter your email.')).toBeInTheDocument();
    expect(screen.getByText('Enter your password.')).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toBeInvalid();
    expect(service.login).not.toHaveBeenCalled();
  });

  it('shows an error for a malformed email', async () => {
    renderWithProviders(<LoginForm onSuccess={vi.fn()} />);
    await fillAndSubmit('nope', 'x');
    expect(await screen.findByText('Enter a valid email address.')).toBeInTheDocument();
  });

  it('signs in with valid credentials and calls onSuccess', async () => {
    const onSuccess = vi.fn();
    renderWithProviders(<LoginForm onSuccess={onSuccess} />);

    await fillAndSubmit(MOCK_CREDENTIALS.email, MOCK_CREDENTIALS.password);

    await waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows an error for wrong credentials', async () => {
    const onSuccess = vi.fn();
    renderWithProviders(<LoginForm onSuccess={onSuccess} />);

    await fillAndSubmit(MOCK_CREDENTIALS.email, 'wrong-password');

    expect(await screen.findByText('Incorrect email or password.')).toBeInTheDocument();
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it('shows a network error from the service', async () => {
    const service: AuthService = {
      login: vi.fn().mockRejectedValue(new AuthError('network')),
      completeNewPassword: vi.fn(),
    };
    renderWithProviders(<LoginForm onSuccess={vi.fn()} />, { authService: service });

    await fillAndSubmit('a@b.co', 'secret');

    expect(await screen.findByText(/couldn't connect/i)).toBeInTheDocument();
  });

  it('falls back to a generic error for unexpected failures', async () => {
    const service: AuthService = { login: vi.fn().mockRejectedValue(new Error('boom')), completeNewPassword: vi.fn() };
    renderWithProviders(<LoginForm onSuccess={vi.fn()} />, { authService: service });

    await fillAndSubmit('a@b.co', 'secret');

    expect(await screen.findByText('Something went wrong. Please try again.')).toBeInTheDocument();
  });

  it('disables the button and shows progress while submitting', async () => {
    let resolve!: () => void;
    const service: AuthService = {
      login: vi.fn(
        () =>
          new Promise<LoginResult>((res) => {
            resolve = () =>
              res({
                kind: 'authenticated',
                session: {
                  token: 't',
                  user: {
                    id: '1',
                    name: 'A',
                    email: 'a@b.co',
                    role: 'admin',
                    companyId: 'white-martins',
                  },
                },
              });
          }),
      ),
      completeNewPassword: vi.fn(),
    };
    renderWithProviders(<LoginForm onSuccess={vi.fn()} />, { authService: service });

    await fillAndSubmit('a@b.co', 'secret');

    const button = await screen.findByRole('button', { name: 'Signing in…' });
    expect(button).toBeDisabled();
    resolve();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled());
  });

  it('toggles password visibility', async () => {
    const user = userEvent.setup();
    renderWithProviders(<LoginForm onSuccess={vi.fn()} />);

    const password = screen.getByLabelText('Password');
    expect(password).toHaveAttribute('type', 'password');

    await user.click(screen.getByRole('button', { name: 'Show password' }));
    expect(password).toHaveAttribute('type', 'text');

    await user.click(screen.getByRole('button', { name: 'Hide password' }));
    expect(password).toHaveAttribute('type', 'password');
  });

  it('keeps the session in localStorage only when "keep me signed in" is checked', async () => {
    const user = userEvent.setup();
    renderWithProviders(<LoginForm onSuccess={vi.fn()} />);

    await user.type(screen.getByLabelText('Email'), MOCK_CREDENTIALS.email);
    await user.type(screen.getByLabelText('Password'), MOCK_CREDENTIALS.password);
    await user.click(screen.getByLabelText('Keep me signed in'));
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    await waitFor(() => expect(window.localStorage.getItem('urea.session')).not.toBeNull());
  });

  it('completes Cognito first-login password changes before entering the app', async () => {
    const onSuccess = vi.fn();
    const challenge: PasswordChangeChallenge = {
      challenge: 'new_password_required',
      username: 'new-user',
      session: 'temporary-cognito-session',
    };
    const service: AuthService = {
      login: vi.fn().mockResolvedValue({ kind: 'password_change_required', challenge }),
      completeNewPassword: vi.fn().mockResolvedValue({
        token: 'new-token',
        user: { id: 'new-user', name: 'Test User', email: 'test@urea.com', role: 'admin', companyId: 'white-martins' },
      } satisfies Session),
    };
    renderWithProviders(<LoginForm onSuccess={onSuccess} />, { authService: service });

    const user = await fillAndSubmit('test@urea.com', 'TemporaryPassword1!');
    expect(await screen.findByRole('heading', { name: 'Create a new password' })).toBeInTheDocument();
    expect(await screen.findByText('Your administrator created this account. Set a password to continue.')).toBeInTheDocument();
    expect(window.localStorage.getItem('urea.session')).toBeNull();
    await user.type(screen.getByLabelText('New password'), 'Str0ngNewPassw0rd!');
    await user.type(screen.getByLabelText('Confirm new password'), 'Str0ngNewPassw0rd!');
    await user.click(screen.getByRole('button', { name: 'Save password' }));

    await waitFor(() => expect(service.completeNewPassword).toHaveBeenCalledWith(challenge, 'Str0ngNewPassw0rd!'));
    expect(onSuccess).toHaveBeenCalledTimes(1);
  });

  it('does not submit a password change that fails the Cognito policy', async () => {
    const challenge: PasswordChangeChallenge = {
      challenge: 'new_password_required',
      username: 'new-user',
      session: 'temporary-cognito-session',
    };
    const service: AuthService = {
      login: vi.fn().mockResolvedValue({ kind: 'password_change_required', challenge }),
      completeNewPassword: vi.fn(),
    };
    renderWithProviders(<LoginForm onSuccess={vi.fn()} />, { authService: service });

    const user = await fillAndSubmit('test@urea.com', 'TemporaryPassword1!');
    await screen.findByLabelText('New password');
    await user.type(screen.getByLabelText('New password'), 'weak');
    await user.type(screen.getByLabelText('Confirm new password'), 'weak');
    await user.click(screen.getByRole('button', { name: 'Save password' }));

    expect(await screen.findByText('Use 12 or more characters with uppercase, lowercase, numbers, and symbols.')).toBeInTheDocument();
    expect(service.completeNewPassword).not.toHaveBeenCalled();
  });

  it('does not create a session when Cognito rejects an expired challenge', async () => {
    const service: AuthService = {
      login: vi.fn().mockResolvedValue({
        kind: 'password_change_required',
        challenge: { challenge: 'new_password_required', username: 'new-user', session: 'expired-session' },
      }),
      completeNewPassword: vi.fn().mockRejectedValue(new AuthError('challenge_expired')),
    };
    renderWithProviders(<LoginForm onSuccess={vi.fn()} />, { authService: service });

    const user = await fillAndSubmit('test@urea.com', 'TemporaryPassword1!');
    await user.type(await screen.findByLabelText('New password'), 'Str0ngNewPassw0rd!');
    await user.type(screen.getByLabelText('Confirm new password'), 'Str0ngNewPassw0rd!');
    await user.click(screen.getByRole('button', { name: 'Save password' }));

    expect(await screen.findByText('The password-change session expired. Sign in again to restart.')).toBeInTheDocument();
    expect(screen.queryByText('Welcome back')).not.toBeInTheDocument();
  });
});
