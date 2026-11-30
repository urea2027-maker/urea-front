import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { I18nextProvider } from 'react-i18next';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider, type AuthService } from '@/features/auth';
import { createMockAuthService } from '@/features/auth/services/mockAuthService';
import i18n from '@/i18n';
import { ThemeProvider } from '@/theme/ThemeProvider';

interface Options {
  route?: string;
  authService?: AuthService;
}

/** Renders a tree with the same providers as the real app, but a memory router and a fast mock API. */
export function renderWithProviders(ui: ReactElement, options: Options = {}) {
  const { route = '/', authService = createMockAuthService({ delayMs: 0 }) } = options;

  return render(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider>
        <AuthProvider service={authService}>
          <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
        </AuthProvider>
      </ThemeProvider>
    </I18nextProvider>,
  );
}
