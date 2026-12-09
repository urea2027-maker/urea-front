import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useMatch } from 'react-router-dom';
import { ROLE_HOME_PATH, useAuth } from '@/features/auth';
import { AppShell, DashboardIcon, SettingsIcon, UserIcon } from '@/shared/components';
import type { CompanyId } from '@/shared/company/companies';

export const ADMIN_SETTINGS_PATH = `${ROLE_HOME_PATH.admin}/settings`;
export const ADMIN_USERS_PATH = `${ROLE_HOME_PATH.admin}/users`;

/** Shell of the admin module: its two menu entries and the breadcrumb of the current page. */
export function AdminLayout({
  companyId,
  children,
}: {
  companyId: CompanyId;
  children: ReactNode;
}) {
  const { t: ta } = useTranslation('admin');
  const { session, logout } = useAuth();
  const inSettings = useMatch(ADMIN_SETTINGS_PATH) !== null;
  const inUsers = useMatch(ADMIN_USERS_PATH) !== null;

  return (
    <AppShell
      companyId={companyId}
      navLabel={ta('nav.label')}
      navItems={[
        {
          to: ROLE_HOME_PATH.admin,
          label: ta('nav.controlPanel'),
          icon: <DashboardIcon />,
          end: true,
        },
        { to: ADMIN_USERS_PATH, label: ta('nav.users'), icon: <UserIcon /> },
        { to: ADMIN_SETTINGS_PATH, label: ta('nav.settings'), icon: <SettingsIcon /> },
      ]}
      topbarStart={ta(inSettings ? 'nav.settings' : inUsers ? 'nav.users' : 'nav.controlPanel')}
      user={session?.user}
      roleLabel={ta('header.role')}
      onLogout={logout}
    >
      {children}
    </AppShell>
  );
}
