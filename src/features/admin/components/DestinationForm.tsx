import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Alert, Button, TextField } from '@/shared/components';
import {
  DESTINATION_MAX_LENGTH,
  FleetError,
  destinationSchema,
  useFleet,
  type DestinationFormValues,
  type Driver,
  type FleetErrorCode,
} from '@/features/fleet';
import styles from './DestinationForm.module.css';

type ValidationKey = 'required' | 'tooLong';

/** Schedules the destination of a driver. Disabled while an open Service Order blocks the unit. */
export function DestinationForm({ driver, blocked }: { driver: Driver; blocked: boolean }) {
  const { t } = useTranslation('admin');
  const { assignDestination } = useFleet();
  const [errorCode, setErrorCode] = useState<FleetErrorCode | null>(null);
  const [saved, setSaved] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<DestinationFormValues>({
    resolver: zodResolver(destinationSchema),
    defaultValues: { destination: driver.destination ?? '' },
  });

  const onSubmit = handleSubmit(async ({ destination }) => {
    setErrorCode(null);
    setSaved(false);
    try {
      const updated = await assignDestination(driver.id, destination);
      reset({ destination: updated.destination ?? '' });
      setSaved(true);
    } catch (error) {
      setErrorCode(error instanceof FleetError ? error.code : 'unknown');
    }
  });

  const message = errors.destination?.message as ValidationKey | undefined;

  return (
    <form className={styles.form} onSubmit={onSubmit} noValidate>
      {blocked && <p className={styles.blocked}>{t('destination.blocked')}</p>}
      {errorCode && <Alert>{t(`destination.errors.${errorCode}`)}</Alert>}

      <TextField
        label={t('destination.label')}
        placeholder={t('destination.placeholder')}
        autoComplete="off"
        disabled={blocked}
        error={
          message
            ? t(`destination.validation.${message}`, { max: DESTINATION_MAX_LENGTH })
            : undefined
        }
        {...register('destination', { onChange: () => setSaved(false) })}
      />

      <Button type="submit" disabled={blocked} loading={isSubmitting}>
        {isSubmitting ? t('destination.submitting') : t('destination.submit')}
      </Button>

      <p className={styles.saved} role="status">
        {saved ? t('destination.saved') : ''}
      </p>
    </form>
  );
}
