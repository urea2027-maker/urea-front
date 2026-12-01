import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ROLE_HOME_PATH, useAuth } from '@/features/auth';
import { AppShell, SettingsIcon, WrenchIcon } from '@/shared/components';
import type { CompanyId } from '@/shared/company/companies';

export const MAINTENANCE_SETTINGS_PATH = `${ROLE_HOME_PATH.maintenance}/settings`;

/** Shell of the maintenance module: its two menu entries, the title, and the photo and name of the user. */
export function MaintenanceLayout({
  companyId,
  children,
}: {
  companyId: CompanyId;
  children: ReactNode;
}) {
  const { t } = useTranslation('maintenance');
  const { session, logout } = useAuth();

  return (
    <AppShell
      companyId={companyId}
      navLabel={t('nav.label')}
      navItems={[
        { to: ROLE_HOME_PATH.maintenance, label: t('nav.module'), icon: <WrenchIcon />, end: true },
        { to: MAINTENANCE_SETTINGS_PATH, label: t('nav.settings'), icon: <SettingsIcon /> },
      ]}
      topbarStart={t('header.title')}
      user={session?.user}
      onLogout={logout}
    >
      {children}
    </AppShell>
  );
}
