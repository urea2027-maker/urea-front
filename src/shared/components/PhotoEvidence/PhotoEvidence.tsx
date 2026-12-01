import { useTranslation } from 'react-i18next';
import styles from './PhotoEvidence.module.css';

interface PhotoEvidenceProps {
  /** What the photo proves ("Opening photo"); always visible, so two photos are never confused. */
  label: string;
  /** Photo as a data URL or URL; without it the slot says that no image was attached. */
  src?: string;
}

/** A photo with its label, or the "No image attached" notice. */
export function PhotoEvidence({ label, src }: PhotoEvidenceProps) {
  const { t } = useTranslation();

  return (
    <figure className={styles.figure}>
      <figcaption className={styles.label}>{label}</figcaption>
      {src ? (
        <img src={src} alt={label} className={styles.photo} />
      ) : (
        <p className={styles.empty}>{t('photo.empty')}</p>
      )}
    </figure>
  );
}
