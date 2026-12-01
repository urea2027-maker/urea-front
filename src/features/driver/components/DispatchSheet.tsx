import { useTranslation } from 'react-i18next';
import { FileTextIcon } from '@/shared/components';
import { formatDateTime } from '@/shared/lib/format';
import type { DispatchSheet as DispatchSheetData } from '../types';
import styles from './DispatchSheet.module.css';

/** The official document that authorizes the departure, with the dispatcher signature. */
export function DispatchSheet({ sheet }: { sheet: DispatchSheetData }) {
  const { t, i18n } = useTranslation('driver');
  const { signature } = sheet;

  return (
    <section className={styles.section} aria-labelledby="dispatch-title">
      <header className={styles.header}>
        <span className={styles.icon} aria-hidden="true">
          <FileTextIcon />
        </span>
        <h2 id="dispatch-title" className={styles.title}>
          {t('dispatch.title')}
        </h2>
      </header>

      <dl className={styles.fields}>
        <div>
          <dt>{t('dispatch.fields.number')}</dt>
          <dd className={styles.number}>{sheet.number}</dd>
        </div>
        <div>
          <dt>{t('dispatch.fields.origin')}</dt>
          <dd>{sheet.origin}</dd>
        </div>
        <div>
          <dt>{t('dispatch.fields.destination')}</dt>
          <dd>{sheet.destination}</dd>
        </div>
        <div>
          <dt>{t('dispatch.fields.product')}</dt>
          <dd>{sheet.product}</dd>
        </div>
        <div>
          <dt>{t('dispatch.fields.issuedAt')}</dt>
          <dd>{formatDateTime(sheet.issuedAt, i18n.language)}</dd>
        </div>
        <div>
          <dt>{t('dispatch.fields.signature')}</dt>
          <dd className={styles.signature}>
            <span className={styles.script} aria-hidden="true">
              {signature.signedBy}
            </span>
            <span>{t('dispatch.signedBy', { name: signature.signedBy })}</span>
            <span className={styles.meta}>
              {t('dispatch.signedAt', { date: formatDateTime(signature.signedAt, i18n.language) })}
            </span>
            <span className={styles.meta}>
              {t('dispatch.signatureCode', { code: signature.code })}
            </span>
          </dd>
        </div>
      </dl>
    </section>
  );
}
