import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { NavLink, useMatch } from 'react-router-dom';
import { ROLE_HOME_PATH, useAuth } from '@/features/auth';
import {
  Avatar,
  Button,
  CompanyLogo,
  DashboardIcon,
  LogoutIcon,
  PoweredBy,
  SettingsIcon,
} from '@/shared/components';
import type { CompanyId } from '@/shared/company/companies';
import styles from './AdminLayout.module.css';

export const ADMIN_SETTINGS_PATH = `${ROLE_HOME_PATH.admin}/settings`;

/** Shell of the admin module: company logo and menu, top bar, and the UREA platform footer. */
export function AdminLayout({
  companyId,
  children,
}: {
  companyId: CompanyId;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const { t: ta } = useTranslation('admin');
  const { session, logout } = useAuth();
  const inSettings = useMatch(ADMIN_SETTINGS_PATH) !== null;
  const user = session?.user;

  return (
    <div className={styles.shell}>
      <aside className={styles.sidebar}>
        <CompanyLogo companyId={companyId} height={36} />
        <nav aria-label={ta('nav.label')}>
          <ul className={styles.menu}>
            <li>
              <NavLink to={ROLE_HOME_PATH.admin} end className={styles.link}>
                <DashboardIcon />
                {ta('nav.controlPanel')}
              </NavLink>
            </li>
            <li>
              <NavLink to={ADMIN_SETTINGS_PATH} className={styles.link}>
                <SettingsIcon />
                {ta('nav.settings')}
              </NavLink>
            </li>
          </ul>
        </nav>
      </aside>

      <div className={styles.content}>
        <header className={styles.topbar}>
          <p className={styles.crumb}>{ta(inSettings ? 'nav.settings' : 'nav.controlPanel')}</p>
          <div className={styles.toolbar}>
            {user && (
              <p className={styles.user}>
                <Avatar name={user.name} src={user.avatarUrl} />
                <span className={styles.userText}>
                  <span className={styles.userName}>{user.name}</span>
                  <span className={styles.userRole}>{ta('header.role')}</span>
                </span>
              </p>
            )}
            <Button variant="ghost" onClick={logout}>
              <LogoutIcon />
              {t('actions.logout')}
            </Button>
          </div>
        </header>

        <main className={styles.main}>{children}</main>

        <footer className={styles.footer}>
          <PoweredBy />
        </footer>
      </div>
    </div>
  );
}
