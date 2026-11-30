import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import styles from './NotFoundPage.module.css';

export function NotFoundPage() {
  const { t } = useTranslation();
  return (
    <main className={styles.page}>
      <h1>{t('notFound.title')}</h1>
      <Link to="/" className={styles.link}>
        {t('notFound.back')}
      </Link>
    </main>
  );
}
