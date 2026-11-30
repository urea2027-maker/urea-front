import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router-dom';
import { LanguageSwitcher, Logo, ThemeToggle } from '@/shared/components';
import { LoginForm } from '../components/LoginForm';
import styles from './LoginPage.module.css';

interface LocationState {
  from?: { pathname: string };
}

export function LoginPage() {
  const { t } = useTranslation('auth');
  const navigate = useNavigate();
  const location = useLocation();
  const destination = (location.state as LocationState | null)?.from?.pathname ?? '/';

  return (
    <div className={styles.page}>
      <aside className={styles.brand}>
        <Logo size={120} />
        <p className={styles.tagline}>{t('brand.tagline')}</p>
      </aside>

      <main className={styles.main}>
        <div className={styles.toolbar}>
          <LanguageSwitcher />
          <ThemeToggle />
        </div>

        <section className={styles.card} aria-labelledby="login-title">
          <div className={styles.mobileLogo}>
            <Logo size={72} />
          </div>
          <h1 id="login-title" className={styles.title}>
            {t('title')}
          </h1>
          <p className={styles.subtitle}>{t('subtitle')}</p>
          <LoginForm onSuccess={() => navigate(destination, { replace: true })} />
        </section>
      </main>
    </div>
  );
}
