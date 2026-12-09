import { useId, useRef, useState, type ChangeEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { PhotoError, readPhoto, type PhotoErrorCode } from '@/shared/lib/photo';
import { Button } from '../Button/Button';
import { CameraIcon, ImageIcon, TrashIcon } from '../icons';
import styles from './PhotoField.module.css';

interface PhotoFieldProps {
  /** Name of the photo ("Photo of the failure"). */
  label: string;
  /** Text of the camera button; the gallery button is always "Choose from gallery". */
  takeLabel: string;
  /** Picked photo as a data URL, or null when there is none. */
  value: string | null;
  onChange: (photo: string | null) => void;
  disabled?: boolean;
  accept?: string;
  maxBytes?: number;
  allowedTypes?: readonly string[];
  errorMessages?: Partial<Record<PhotoErrorCode, string>>;
}

/**
 * Optional photo: take it with the device camera or pick it from the gallery, preview it and remove it.
 * Two file inputs on purpose: one with `capture` opens the camera, but on phones it hides the gallery.
 */
export function PhotoField({
  label,
  takeLabel,
  value,
  onChange,
  disabled,
  accept = 'image/*',
  maxBytes,
  allowedTypes,
  errorMessages,
}: PhotoFieldProps) {
  const { t } = useTranslation();
  const labelId = useId();
  const cameraInput = useRef<HTMLInputElement>(null);
  const galleryInput = useRef<HTMLInputElement>(null);
  const [errorCode, setErrorCode] = useState<PhotoErrorCode | null>(null);

  const pick = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;
    setErrorCode(null);
    try {
      onChange(await readPhoto(file, { maxBytes, allowedTypes }));
    } catch (error) {
      setErrorCode(error instanceof PhotoError ? error.code : 'unreadable');
    }
    input.value = ''; // picking the same file again must fire a change
  };

  return (
    <div className={styles.field} role="group" aria-labelledby={labelId}>
      <p id={labelId} className={styles.label}>
        {label}
      </p>

      {value ? (
        <img src={value} alt={t('photo.preview')} className={styles.preview} />
      ) : (
        <p className={styles.empty}>{t('photo.noneSelected')}</p>
      )}

      {errorCode && (
        <p role="alert" className={styles.error}>
          {errorMessages?.[errorCode] ?? t(`photo.errors.${errorCode}`)}
        </p>
      )}

      <div className={styles.actions}>
        <Button variant="ghost" disabled={disabled} onClick={() => cameraInput.current?.click()}>
          <CameraIcon />
          {takeLabel}
        </Button>
        <Button variant="ghost" disabled={disabled} onClick={() => galleryInput.current?.click()}>
          <ImageIcon />
          {t('photo.choose')}
        </Button>
        {value && (
          <Button variant="ghost" disabled={disabled} onClick={() => onChange(null)}>
            <TrashIcon />
            {t('photo.remove')}
          </Button>
        )}
      </div>

      <input
        ref={cameraInput}
        type="file"
        accept={accept}
        capture="environment"
        hidden
        aria-label={takeLabel}
        onChange={pick}
      />
      <input
        ref={galleryInput}
        type="file"
        accept={accept}
        hidden
        aria-label={t('photo.choose')}
        onChange={pick}
      />
    </div>
  );
}
