import { useMemo, type ReactNode } from 'react';
import { I18nextProvider } from 'react-i18next';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider, createAuthService } from '@/features/auth';
import i18n from '@/i18n';
import { ThemeProvider } from '@/theme/ThemeProvider';

/** Single place where global providers are composed. */
export function AppProviders({ children }: { children: ReactNode }) {
  const authService = useMemo(() => createAuthService(), []);

  return (
    <I18nextProvider i18n={i18n}>
      <ThemeProvider>
        <AuthProvider service={authService}>
          <BrowserRouter>{children}</BrowserRouter>
        </AuthProvider>
      </ThemeProvider>
    </I18nextProvider>
  );
}
