import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Dialog, TextField } from '@/shared/components';
import { FleetUnitError, type FleetUnitErrorKind } from './fleetUnitError';
import type { FleetUnit, SaveFleetUnit } from './types';
import styles from './FleetUnitsPage.module.css';

interface FleetUnitEditorDialogProps {
  unit: FleetUnit | null;
  onClose: () => void;
  onSave: (input: SaveFleetUnit) => Promise<void>;
}

export function FleetUnitEditorDialog({ unit, onClose, onSave }: FleetUnitEditorDialogProps) {
  const { t } = useTranslation('admin');
  const [tractorPlate, setTractorPlate] = useState(unit?.tractorPlate ?? '');
  const [trailerPlate, setTrailerPlate] = useState(unit?.trailerPlate ?? '');
  const [model, setModel] = useState(unit?.model ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [errorKind, setErrorKind] = useState<FleetUnitErrorKind | null>(null);
  const [saving, setSaving] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const tractor = tractorPlate.trim().toUpperCase();
    const trailer = trailerPlate.trim().toUpperCase();
    const nextErrors: Record<string, string> = {};
    if (!tractor) nextErrors.tractorPlate = t('fleetUnits.validation.required');
    else if (!/^[A-Z0-9-]{1,16}$/.test(tractor))
      nextErrors.tractorPlate = t('fleetUnits.validation.plateFormat');
    if (!trailer) nextErrors.trailerPlate = t('fleetUnits.validation.required');
    else if (!/^[A-Z0-9-]{1,16}$/.test(trailer))
      nextErrors.trailerPlate = t('fleetUnits.validation.plateFormat');
    if (tractor && trailer && tractor === trailer)
      nextErrors.trailerPlate = t('fleetUnits.validation.samePlates');
    if (!model.trim()) nextErrors.model = t('fleetUnits.validation.required');
    else if (model.trim().length > 100) nextErrors.model = t('fleetUnits.validation.modelLength');
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    setErrorKind(null);
    try {
      await onSave({ tractorPlate: tractor, trailerPlate: trailer, model: model.trim() });
    } catch (error) {
      setErrorKind(error instanceof FleetUnitError ? error.kind : 'unknown');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open
      onClose={onClose}
      title={t(unit ? 'fleetUnits.form.editTitle' : 'fleetUnits.form.createTitle')}
      description={t('fleetUnits.form.description')}
    >
      <form className={styles.form} onSubmit={submit} noValidate>
        {errorKind && (
          <p role="alert" className={styles.errorText}>
            {t(`fleetUnits.errors.${errorKind}`)}
          </p>
        )}
        <div className={styles.fields}>
          <TextField
            label={t('fleetUnits.form.tractorPlate')}
            required
            maxLength={16}
            autoCapitalize="characters"
            value={tractorPlate}
            error={errors.tractorPlate}
            onChange={(event) => setTractorPlate(event.target.value)}
          />
          <TextField
            label={t('fleetUnits.form.trailerPlate')}
            required
            maxLength={16}
            autoCapitalize="characters"
            value={trailerPlate}
            error={errors.trailerPlate}
            onChange={(event) => setTrailerPlate(event.target.value)}
          />
          <TextField
            label={t('fleetUnits.form.model')}
            required
            maxLength={100}
            value={model}
            error={errors.model}
            onChange={(event) => setModel(event.target.value)}
          />
        </div>
        <div className={styles.actions}>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            {t('fleetUnits.form.cancel')}
          </Button>
          <Button type="submit" loading={saving}>
            {t(unit ? 'fleetUnits.form.save' : 'fleetUnits.form.create')}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
