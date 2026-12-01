import { useTranslation } from 'react-i18next';
import { LanguageSwitcher } from '../LanguageSwitcher/LanguageSwitcher';
import { ThemeToggle } from '../ThemeToggle/ThemeToggle';
import styles from './SettingsPanel.module.css';

/** Settings page shared by every role module: language and theme. */
export function SettingsPanel() {
  const { t } = useTranslation();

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
