import { useTranslation } from 'react-i18next';
import { Logo } from '../Logo/Logo';
import styles from './PoweredBy.module.css';

/** Footer line that shows UREA as the parent platform. */
export function PoweredBy() {
  const { t } = useTranslation();
  return (
    <p className={styles.poweredBy}>
      <Logo size={24} alt="" />
      <span>{t('company.poweredBy', { platform: 'UREA' })}</span>
    </p>
  );
}
