import { useTranslation } from 'react-i18next';
import { useAuth, type Role } from '@/features/auth';
import { Button, LanguageSwitcher, Logo, ThemeToggle } from '@/shared/components';
import styles from './PanelPage.module.css';

/** Landing page of a role without a module yet (admin and driver have their own): a placeholder. */
export function PanelPage({ role }: { role: Exclude<Role, 'admin' | 'driver'> }) {
  const { t } = useTranslation();
  const { session, logout } = useAuth();

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <Logo size={44} />
        <div className={styles.toolbar}>
          <LanguageSwitcher />
          <ThemeToggle />
        </div>
      </header>
      <main className={styles.main}>
        <p className={styles.role}>{t(`panels.${role}.title`)}</p>
        <h1>{t('home.greeting', { name: session?.user.name })}</h1>
        <p className={styles.description}>{t(`panels.${role}.description`)}</p>
        <Button variant="ghost" onClick={logout}>
          {t('actions.logout')}
        </Button>
      </main>
    </div>
  );
}
