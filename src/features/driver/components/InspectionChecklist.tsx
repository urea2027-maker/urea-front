import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Alert, Button, CheckCircleIcon, ClipboardIcon, TextAreaField } from '@/shared/components';
import { formatDateTime } from '@/shared/lib/format';
import { DriverError, type DriverErrorCode } from '../errors';
import {
  inspectionSchema,
  NOTES_MAX_LENGTH,
  type InspectionFormValues,
} from '../schemas/inspectionSchema';
import type { DriverOrderFormValues } from '../schemas/driverOrderSchema';
import { useDriver } from '../state/useDriver';
import { orderDefaultsFor } from '../trip';
import { INSPECTION_ITEMS, type Inspection, type InspectionAnswers } from '../types';
import styles from './InspectionChecklist.module.css';

const RESULTS = ['conforming', 'observation'] as const;

interface InspectionChecklistProps {
  inspection: Inspection;
  /** Opens the Service Order form with what the inspection found. */
  onOpenOrder: (defaults: Partial<DriverOrderFormValues>) => void;
}

/** Pre-trip check: seven points, each conforming or with an observation, plus free notes. */
export function InspectionChecklist({ inspection, onOpenOrder }: InspectionChecklistProps) {
  const { t, i18n } = useTranslation('driver');
  const { submitInspection } = useDriver();
  const [errorCode, setErrorCode] = useState<DriverErrorCode | null>(null);
  const completed = inspection.status === 'completed';

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<InspectionFormValues>({
    resolver: zodResolver(inspectionSchema),
    defaultValues: { notes: '' },
  });

  const values = useWatch({ control });
  const hasObservation = INSPECTION_ITEMS.some((item) => values[item] === 'observation');
  const notes = values.notes?.trim() ?? '';

  const onSubmit = handleSubmit(async ({ notes: text, ...answers }) => {
    if (hasObservation) return; // an observation goes through a Service Order, not through here
    setErrorCode(null);
    try {
      await submitInspection({ answers: answers as InspectionAnswers, notes: text });
    } catch (error) {
      setErrorCode(error instanceof DriverError ? error.code : 'unknown');
    }
  });

  return (
    <section className={styles.section} aria-labelledby="inspection-title">
      <header className={styles.header}>
        <span className={styles.icon} aria-hidden="true">
          <ClipboardIcon />
        </span>
        <div className={styles.heading}>
          <h2 id="inspection-title" className={styles.title}>
            {t('inspection.title')}
          </h2>
          <p className={styles.description}>{t('inspection.description')}</p>
        </div>
        <p className={styles.status} data-status={inspection.status}>
          {t(`inspection.status.${inspection.status}`)}
        </p>
      </header>

      {completed ? (
        <p role="status" className={styles.done}>
          <CheckCircleIcon />
          {t('inspection.completedSummary', {
            date: formatDateTime(inspection.completedAt ?? '', i18n.language),
          })}
        </p>
      ) : (
        <form className={styles.form} onSubmit={onSubmit} noValidate>
          {errorCode && <Alert>{t(`inspection.errors.${errorCode}`)}</Alert>}

          {INSPECTION_ITEMS.map((item) => {
            const message = errors[item]?.message;
            return (
              <fieldset key={item} className={styles.item}>
                <legend className={styles.legend}>{t(`inspection.items.${item}`)}</legend>
                <div className={styles.options}>
                  {RESULTS.map((result) => (
                    <label key={result} className={styles.option} data-result={result}>
                      <input type="radio" value={result} {...register(item)} />
                      <span>{t(`inspection.results.${result}`)}</span>
                    </label>
                  ))}
                </div>
                {message && (
                  <p className={styles.error} role="alert">
                    {t('inspection.validation.answerRequired')}
                  </p>
                )}
              </fieldset>
            );
          })}

          <TextAreaField
            label={t('inspection.notes.label')}
            hint={t('inspection.notes.hint')}
            error={
              errors.notes
                ? t('inspection.validation.notesTooLong', { max: NOTES_MAX_LENGTH })
                : undefined
            }
            {...register('notes')}
          />

          {hasObservation ? (
            <div className={styles.actions}>
              <Button
                variant="danger"
                disabled={!notes}
                onClick={() => onOpenOrder({ ...orderDefaultsFor(values), description: notes })}
              >
                {t('inspection.openOrder')}
              </Button>
              {!notes && <p className={styles.hint}>{t('inspection.needsDescription')}</p>}
            </div>
          ) : (
            <div className={styles.actions}>
              <Button type="submit" loading={isSubmitting}>
                {isSubmitting ? t('inspection.completing') : t('inspection.complete')}
              </Button>
            </div>
          )}
        </form>
      )}
    </section>
  );
}
