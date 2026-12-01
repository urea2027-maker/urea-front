import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { FleetError, useFleet, type FleetErrorCode } from '@/features/fleet';
import { Alert, Button, CheckCircleIcon, PhotoField, TextAreaField } from '@/shared/components';
import { NOTES_MAX_LENGTH, releaseSchema, type ReleaseFormValues } from '../schemas/releaseSchema';
import styles from './ReleaseForm.module.css';

type ValidationKey = 'notesRequired' | 'notesTooLong';

interface ReleaseFormProps {
  orderId: string;
  /** Called once the service confirmed the release (and so notified the driver and the admin). */
  onReleased: () => void;
}

/** Closes the repair: what was done, an optional photo of the repaired unit, and the release. */
export function ReleaseForm({ orderId, onReleased }: ReleaseFormProps) {
  const { t } = useTranslation('maintenance');
  const { releaseServiceOrder } = useFleet();
  const [errorCode, setErrorCode] = useState<FleetErrorCode | null>(null);
  // Optional and not validated: it never blocks the release.
  const [photo, setPhoto] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ReleaseFormValues>({
    resolver: zodResolver(releaseSchema),
    defaultValues: { notes: '' },
  });

  const onSubmit = handleSubmit(async ({ notes }) => {
    setErrorCode(null);
    try {
      await releaseServiceOrder(orderId, { notes, photo: photo ?? undefined });
      onReleased();
    } catch (error) {
      setErrorCode(error instanceof FleetError ? error.code : 'unknown');
    }
  });

  const notesError = errors.notes?.message
    ? t(`release.validation.${errors.notes.message as ValidationKey}`, { max: NOTES_MAX_LENGTH })
    : undefined;

  return (
    <form className={styles.form} onSubmit={onSubmit} noValidate>
      {errorCode && <Alert>{t(`release.errors.${errorCode}`)}</Alert>}

      <TextAreaField label={t('release.notes')} error={notesError} {...register('notes')} />

      <PhotoField
        label={t('release.photo')}
        takeLabel={t('release.takePhoto')}
        value={photo}
        onChange={setPhoto}
        disabled={isSubmitting}
      />

      <Button type="submit" variant="success" className={styles.submit} loading={isSubmitting}>
        <CheckCircleIcon />
        {isSubmitting ? t('release.submitting') : t('release.submit')}
      </Button>
    </form>
  );
}
