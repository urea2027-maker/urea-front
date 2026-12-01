import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/features/auth';
import { Alert, Button, PhotoField, SelectField } from '@/shared/components';
import { FleetError, type FleetErrorCode } from '../errors';
import { serviceOrderSchema, type ServiceOrderFormValues } from '../schemas/serviceOrderSchema';
import { useFleet } from '../state/useFleet';
import type { Driver } from '../types';
import styles from './NewServiceOrderForm.module.css';

type ValidationKey = 'driverRequired' | 'unitRequired' | 'problemRequired';

const UNITS = ['tractor', 'trailer', 'both'] as const;
const PROBLEMS = ['mechanical', 'trailer', 'documentation', 'other'] as const;

interface NewServiceOrderFormProps {
  drivers: Driver[];
  onClose: () => void;
}

/** Registers an incident that stops a unit. The reporter is the user in session. */
export function NewServiceOrderForm({ drivers, onClose }: NewServiceOrderFormProps) {
  const { t } = useTranslation('fleet');
  const { session } = useAuth();
  const { createServiceOrder } = useFleet();
  const [errorCode, setErrorCode] = useState<FleetErrorCode | null>(null);
  const [createdId, setCreatedId] = useState<string | null>(null);
  // Optional and not validated: it never blocks the order.
  const [photo, setPhoto] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ServiceOrderFormValues>({
    resolver: zodResolver(serviceOrderSchema),
    defaultValues: { driverId: '' },
  });

  const reporter = session?.user.name ?? '';

  const onSubmit = handleSubmit(async (values) => {
    setErrorCode(null);
    try {
      const order = await createServiceOrder({
        ...values,
        reportedBy: reporter,
        openingPhoto: photo ?? undefined,
      });
      setCreatedId(order.id);
    } catch (error) {
      setErrorCode(error instanceof FleetError ? error.code : 'unknown');
    }
  });

  const fieldError = (message?: string) =>
    message ? t(`serviceOrder.validation.${message as ValidationKey}`) : undefined;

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
        label={t('serviceOrder.fields.driver')}
        error={fieldError(errors.driverId?.message)}
        {...register('driverId')}
      >
        <option value="">{t('serviceOrder.fields.driverPlaceholder')}</option>
        {drivers.map((d) => (
          <option key={d.id} value={d.id}>
            {d.name}
          </option>
        ))}
      </SelectField>

      <SelectField
        label={t('serviceOrder.fields.unit')}
        error={fieldError(errors.unit?.message)}
        defaultValue=""
        {...register('unit')}
      >
        <option value="">{t('serviceOrder.fields.unitPlaceholder')}</option>
        {UNITS.map((unit) => (
          <option key={unit} value={unit}>
            {t(`unit.${unit}`)}
          </option>
        ))}
      </SelectField>

      <SelectField
        label={t('serviceOrder.fields.problem')}
        error={fieldError(errors.problem?.message)}
        defaultValue=""
        {...register('problem')}
      >
        <option value="">{t('serviceOrder.fields.problemPlaceholder')}</option>
        {PROBLEMS.map((problem) => (
          <option key={problem} value={problem}>
            {t(`problem.${problem}`)}
          </option>
        ))}
      </SelectField>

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
        <Button type="submit" loading={isSubmitting}>
          {isSubmitting ? t('serviceOrder.submitting') : t('serviceOrder.submit')}
        </Button>
      </div>
    </form>
  );
}
