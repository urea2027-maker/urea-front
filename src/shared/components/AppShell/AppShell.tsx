import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { NavLink } from 'react-router-dom';
import type { CompanyId } from '@/shared/company/companies';
import { Avatar } from '../Avatar/Avatar';
import { Button } from '../Button/Button';
import { CompanyLogo } from '../CompanyLogo/CompanyLogo';
import { LogoutIcon } from '../icons';
import { PoweredBy } from '../PoweredBy/PoweredBy';
import styles from './AppShell.module.css';

export interface NavItem {
  to: string;
  label: string;
  icon: ReactNode;
  /** Only active on the exact path (the landing entry of a module). */
  end?: boolean;
}

interface AppShellProps {
  companyId: CompanyId;
  navLabel: string;
  navItems: NavItem[];
  /** Left side of the top bar: breadcrumb or operational state. */
  topbarStart: ReactNode;
  user?: { name: string; avatarUrl?: string };
  /** Role shown under the user name; omit when the top bar already says it. */
  roleLabel?: string;
  onLogout: () => void;
  children: ReactNode;
}

/** Shell shared by the role modules: company logo and menu, top bar with the user, UREA footer. */
export function AppShell({
  companyId,
  navLabel,
  navItems,
  topbarStart,
  user,
  roleLabel,
  onLogout,
  children,
}: AppShellProps) {
  const { t } = useTranslation();

  return (
    <div className={styles.shell}>
      <aside className={styles.sidebar}>
        <CompanyLogo companyId={companyId} height={36} />
        <nav aria-label={navLabel}>
          <ul className={styles.menu}>
            {navItems.map((item) => (
              <li key={item.to}>
                <NavLink to={item.to} end={item.end} className={styles.link}>
                  {item.icon}
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </aside>

      <div className={styles.content}>
        <header className={styles.topbar}>
          <div className={styles.crumb}>{topbarStart}</div>
          <div className={styles.toolbar}>
            {user && (
              <p className={styles.user}>
                <Avatar name={user.name} src={user.avatarUrl} />
                <span className={styles.userText}>
                  <span className={styles.userName}>{user.name}</span>
                  {roleLabel && <span className={styles.userRole}>{roleLabel}</span>}
                </span>
              </p>
            )}
            <Button variant="ghost" onClick={onLogout}>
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
