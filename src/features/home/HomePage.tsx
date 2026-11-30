import { useTranslation } from 'react-i18next';
import { useAuth } from '@/features/auth';
import { Button, LanguageSwitcher, Logo, ThemeToggle } from '@/shared/components';
import styles from './HomePage.module.css';

export function HomePage() {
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
        <h1>{t('home.greeting', { name: session?.user.name })}</h1>
        <p className={styles.description}>{t('home.description')}</p>
        <Button variant="ghost" onClick={logout}>
          {t('actions.logout')}
        </Button>
      </main>
    </div>
  );
}
