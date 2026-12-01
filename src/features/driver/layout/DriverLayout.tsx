import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ROLE_HOME_PATH, useAuth } from '@/features/auth';
import { AppShell, SettingsIcon, TruckIcon } from '@/shared/components';
import type { CompanyId } from '@/shared/company/companies';
import { OperationalState } from '../components/OperationalState';
import { useDriver } from '../state/useDriver';

export const DRIVER_SETTINGS_PATH = `${ROLE_HOME_PATH.driver}/settings`;

/** Shell of the driver module: menu, and a header with the operational state, photo and name. */
export function DriverLayout({
  companyId,
  children,
}: {
  companyId: CompanyId;
  children: ReactNode;
}) {
  const { t } = useTranslation('driver');
  const { session, logout } = useAuth();
  const { state } = useDriver();

  return (
    <AppShell
      companyId={companyId}
      navLabel={t('nav.label')}
      navItems={[
        { to: ROLE_HOME_PATH.driver, label: t('nav.module'), icon: <TruckIcon />, end: true },
        { to: DRIVER_SETTINGS_PATH, label: t('nav.settings'), icon: <SettingsIcon /> },
      ]}
      topbarStart={state.status === 'ready' && <OperationalState status={state.trip.status} />}
      user={session?.user}
      roleLabel={t('header.role')}
      onLogout={logout}
    >
      {children}
    </AppShell>
  );
}
