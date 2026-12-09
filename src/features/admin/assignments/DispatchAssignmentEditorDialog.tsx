import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Dialog, SelectField, TextField } from '@/shared/components';
import { DispatchAssignmentError, type DispatchAssignmentErrorKind } from './dispatchAssignmentError';
import type { CreateDispatchAssignment, DispatchAssignmentOverview } from './types';
import styles from './DispatchAssignmentsPage.module.css';

interface DispatchAssignmentEditorDialogProps {
  overview: DispatchAssignmentOverview;
  onClose: () => void;
  onSave: (input: CreateDispatchAssignment) => Promise<void>;
}

type FormValues = {
  driverId: string;
  fleetUnitId: string;
  originName: string;
  originAddress: string;
  originLat: string;
  originLng: string;
  destinationName: string;
  destinationAddress: string;
  destinationLat: string;
  destinationLng: string;
  product: string;
};

export function DispatchAssignmentEditorDialog({
  overview,
  onClose,
  onSave,
}: DispatchAssignmentEditorDialogProps) {
  const { t } = useTranslation('admin');
  const availableDrivers = overview.drivers.filter((driver) => driver.available);
  const initialDriver = availableDrivers.find((driver) =>
    overview.fleetUnits.some((unit) => !unit.assignedDriverId || unit.assignedDriverId === driver.id),
  ) ?? availableDrivers[0];
  const availableUnits = overview.fleetUnits.filter(
    (unit) => !unit.assignedDriverId || unit.assignedDriverId === initialDriver?.id,
  );
  const [values, setValues] = useState<FormValues>({
    driverId: initialDriver?.id ?? '',
    fleetUnitId: availableUnits[0]?.id ?? '',
    originName: '',
    originAddress: '',
    originLat: '',
    originLng: '',
    destinationName: '',
    destinationAddress: '',
    destinationLat: '',
    destinationLng: '',
    product: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [errorKind, setErrorKind] = useState<DispatchAssignmentErrorKind | null>(null);
  const [saving, setSaving] = useState(false);
  const selectedDriver = overview.drivers.find((driver) => driver.id === values.driverId);
  const selectableUnits = overview.fleetUnits.filter(
    (unit) => !unit.assignedDriverId || unit.assignedDriverId === values.driverId,
  );

  const update = (key: keyof FormValues, value: string) => {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: '' }));
    if (key === 'driverId') {
      const nextUnit = overview.fleetUnits.find(
        (unit) => !unit.assignedDriverId || unit.assignedDriverId === value,
      );
      setValues((current) => ({ ...current, driverId: value, fleetUnitId: nextUnit?.id ?? '' }));
    }
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!values.driverId || !selectedDriver?.available) nextErrors.driverId = t('dispatchAssignments.validation.driver');
    if (!values.fleetUnitId) nextErrors.fleetUnitId = t('dispatchAssignments.validation.unit');
    for (const field of ['originName', 'originAddress', 'destinationName', 'destinationAddress', 'product'] as const) {
      if (!values[field].trim()) nextErrors[field] = t('dispatchAssignments.validation.required');
      else if (values[field].trim().length > 120)
        nextErrors[field] = t('dispatchAssignments.validation.tooLong');
    }
    const coordinateFields = ['originLat', 'originLng', 'destinationLat', 'destinationLng'] as const;
    for (const field of coordinateFields) {
      const value = Number(values[field]);
      const isLatitude = field.endsWith('Lat');
      if (values[field].trim() === '' || !Number.isFinite(value) ||
          (isLatitude ? value < -90 || value > 90 : value < -180 || value > 180)) {
        nextErrors[field] = t('dispatchAssignments.validation.coordinates');
      }
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    setErrorKind(null);
    try {
      await onSave({
        driverId: values.driverId,
        fleetUnitId: values.fleetUnitId,
        origin: {
          name: values.originName.trim(),
          address: values.originAddress.trim(),
          point: { lat: Number(values.originLat), lng: Number(values.originLng) },
        },
        destination: {
          name: values.destinationName.trim(),
          address: values.destinationAddress.trim(),
          point: { lat: Number(values.destinationLat), lng: Number(values.destinationLng) },
        },
        product: values.product.trim(),
      });
    } catch (error) {
      setErrorKind(error instanceof DispatchAssignmentError ? error.kind : 'unknown');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open
      onClose={onClose}
      size="lg"
      title={t('dispatchAssignments.form.title')}
      description={t('dispatchAssignments.form.description')}
    >
      <form className={styles.form} onSubmit={submit} noValidate>
        {errorKind && <p role="alert" className={styles.errorText}>{t(`dispatchAssignments.errors.${errorKind}`)}</p>}
        <div className={styles.fields}>
          <SelectField
            label={t('dispatchAssignments.form.driver')}
            required
            value={values.driverId}
            error={errors.driverId}
            onChange={(event) => update('driverId', event.target.value)}
          >
            <option value="">{t('dispatchAssignments.form.selectDriver')}</option>
            {overview.drivers.map((driver) => (
              <option key={driver.id} value={driver.id} disabled={!driver.available}>
                {driver.name}{driver.available ? '' : ` — ${t(`dispatchAssignments.reasons.${driver.unavailableReason ?? 'dispatch_assigned'}`)}`}
              </option>
            ))}
          </SelectField>
          <SelectField
            label={t('dispatchAssignments.form.unit')}
            required
            value={values.fleetUnitId}
            error={errors.fleetUnitId}
            onChange={(event) => update('fleetUnitId', event.target.value)}
          >
            <option value="">{t('dispatchAssignments.form.selectUnit')}</option>
            {selectableUnits.map((unit) => (
              <option key={unit.id} value={unit.id}>
                {unit.tractorPlate} / {unit.trailerPlate} — {unit.model}
              </option>
            ))}
          </SelectField>
          <TextField
            label={t('dispatchAssignments.form.originName')}
            required
            maxLength={120}
            value={values.originName}
            error={errors.originName}
            onChange={(event) => update('originName', event.target.value)}
          />
          <TextField
            label={t('dispatchAssignments.form.originAddress')}
            required
            maxLength={120}
            value={values.originAddress}
            error={errors.originAddress}
            onChange={(event) => update('originAddress', event.target.value)}
          />
          <TextField
            label={t('dispatchAssignments.form.originLatitude')}
            type="number"
            inputMode="decimal"
            step="any"
            required
            value={values.originLat}
            error={errors.originLat}
            onChange={(event) => update('originLat', event.target.value)}
          />
          <TextField
            label={t('dispatchAssignments.form.originLongitude')}
            type="number"
            inputMode="decimal"
            step="any"
            required
            value={values.originLng}
            error={errors.originLng}
            onChange={(event) => update('originLng', event.target.value)}
          />
          <TextField
            label={t('dispatchAssignments.form.destinationName')}
            required
            maxLength={120}
            value={values.destinationName}
            error={errors.destinationName}
            onChange={(event) => update('destinationName', event.target.value)}
          />
          <TextField
            label={t('dispatchAssignments.form.destinationAddress')}
            required
            maxLength={120}
            value={values.destinationAddress}
            error={errors.destinationAddress}
            onChange={(event) => update('destinationAddress', event.target.value)}
          />
          <TextField
            label={t('dispatchAssignments.form.destinationLatitude')}
            type="number"
            inputMode="decimal"
            step="any"
            required
            value={values.destinationLat}
            error={errors.destinationLat}
            onChange={(event) => update('destinationLat', event.target.value)}
          />
          <TextField
            label={t('dispatchAssignments.form.destinationLongitude')}
            type="number"
            inputMode="decimal"
            step="any"
            required
            value={values.destinationLng}
            error={errors.destinationLng}
            onChange={(event) => update('destinationLng', event.target.value)}
          />
          <TextField
            label={t('dispatchAssignments.form.product')}
            required
            maxLength={120}
            value={values.product}
            error={errors.product}
            onChange={(event) => update('product', event.target.value)}
          />
        </div>
        <div className={styles.actions}>
          <Button variant="ghost" disabled={saving} onClick={onClose}>
            {t('dispatchAssignments.form.cancel')}
          </Button>
          <Button type="submit" loading={saving} disabled={!selectedDriver?.available || selectableUnits.length === 0}>
            {t('dispatchAssignments.form.create')}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
