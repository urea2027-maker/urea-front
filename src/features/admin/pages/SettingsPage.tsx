import { useTranslation } from 'react-i18next';
import { LanguageSwitcher, ThemeToggle } from '@/shared/components';
import styles from './SettingsPage.module.css';

/** Language and theme, moved out of the header into their own menu entry. */
export function SettingsPage() {
  const { t } = useTranslation('admin');

  return (
    <div className={styles.page}>
      <header>
        <h1 className={styles.title}>{t('settings.title')}</h1>
        <p className={styles.subtitle}>{t('settings.subtitle')}</p>
      </header>

      <section className={styles.section} aria-labelledby="settings-language">
        <h2 id="settings-language" className={styles.heading}>
          {t('settings.language')}
        </h2>
        <LanguageSwitcher />
      </section>

      <section className={styles.section} aria-labelledby="settings-theme">
        <h2 id="settings-theme" className={styles.heading}>
          {t('settings.theme')}
        </h2>
        <ThemeToggle />
      </section>
    </div>
  );
}
