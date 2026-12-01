import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/features/auth';
import { Alert, Button, PhotoField, SelectField, TextAreaField } from '@/shared/components';
import { DriverError, type DriverErrorCode } from '../errors';
import { driverOrderSchema, type DriverOrderFormValues } from '../schemas/driverOrderSchema';
import { NOTES_MAX_LENGTH } from '../schemas/inspectionSchema';
import { useDriver } from '../state/useDriver';
import styles from './DriverServiceOrderForm.module.css';

type ValidationKey =
  'unitRequired' | 'problemRequired' | 'descriptionRequired' | 'descriptionTooLong';

const UNITS = ['tractor', 'trailer', 'both'] as const;
const PROBLEMS = ['mechanical', 'trailer', 'documentation', 'other'] as const;

interface DriverServiceOrderFormProps {
  /** Values suggested by the inspection; the driver can change them. */
  defaults?: Partial<DriverOrderFormValues>;
  onClose: () => void;
}

/** Reports a problem that blocks the unit. The reporter is the driver in session. */
export function DriverServiceOrderForm({ defaults, onClose }: DriverServiceOrderFormProps) {
  const { t } = useTranslation('driver');
  const { t: tf } = useTranslation('fleet');
  const { session } = useAuth();
  const { openServiceOrder } = useDriver();
  const [errorCode, setErrorCode] = useState<DriverErrorCode | null>(null);
  const [createdId, setCreatedId] = useState<string | null>(null);
  // Optional and not validated: it never blocks the submission.
  const [photo, setPhoto] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<DriverOrderFormValues>({
    resolver: zodResolver(driverOrderSchema),
    defaultValues: {
      unit: defaults?.unit,
      problem: defaults?.problem,
      description: defaults?.description ?? '',
    },
  });

  const reporter = session?.user.name ?? '';

  const onSubmit = handleSubmit(async (values) => {
    setErrorCode(null);
    try {
      const order = await openServiceOrder({
        ...values,
        openingPhoto: photo ?? undefined,
        reportedBy: reporter,
      });
      setCreatedId(order.id);
    } catch (error) {
      setErrorCode(error instanceof DriverError ? error.code : 'unknown');
    }
  });

  const fieldError = (message?: string) =>
    message
      ? t(`serviceOrder.validation.${message as ValidationKey}`, { max: NOTES_MAX_LENGTH })
      : undefined;

  if (createdId) {
    return (
      <div className={styles.form}>
        <p role="status" className={styles.created}>
          {t('serviceOrder.created', { id: createdId })}
        </p>
        <Button onClick={onClose}>{t('serviceOrder.close')}</Button>
      </div>
    );
  }

  return (
    <form className={styles.form} onSubmit={onSubmit} noValidate>
      {errorCode && <Alert>{t(`serviceOrder.errors.${errorCode}`)}</Alert>}

      <SelectField
        label={t('serviceOrder.fields.unit')}
        error={fieldError(errors.unit?.message)}
        {...register('unit')}
      >
        <option value="">{t('serviceOrder.fields.unitPlaceholder')}</option>
        {UNITS.map((unit) => (
          <option key={unit} value={unit}>
            {tf(`unit.${unit}`)}
          </option>
        ))}
      </SelectField>

      <SelectField
        label={t('serviceOrder.fields.problem')}
        error={fieldError(errors.problem?.message)}
        {...register('problem')}
      >
        <option value="">{t('serviceOrder.fields.problemPlaceholder')}</option>
        {PROBLEMS.map((problem) => (
          <option key={problem} value={problem}>
            {tf(`problem.${problem}`)}
          </option>
        ))}
      </SelectField>

      <TextAreaField
        label={t('serviceOrder.fields.description')}
        error={fieldError(errors.description?.message)}
        {...register('description')}
      />

      <PhotoField
        label={t('serviceOrder.fields.photo')}
        takeLabel={t('serviceOrder.takePhoto')}
        value={photo}
        onChange={setPhoto}
        disabled={isSubmitting}
      />

      <p className={styles.reporter}>{t('serviceOrder.reportedBy', { name: reporter })}</p>

      <div className={styles.actions}>
        <Button variant="ghost" onClick={onClose}>
          {t('serviceOrder.cancel')}
        </Button>
        <Button type="submit" variant="danger" loading={isSubmitting}>
          {isSubmitting ? t('serviceOrder.submitting') : t('serviceOrder.submit')}
        </Button>
      </div>
    </form>
  );
}
