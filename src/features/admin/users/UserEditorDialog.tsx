import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { type Role } from '@/features/auth';
import { Button, Dialog, PhotoField, SelectField, TextField } from '@/shared/components';
import { UserManagementError, type UserManagementErrorKind } from './userManagementError';
import type { AdminUser, SaveAdminUser } from './types';
import styles from './UserEditorDialog.module.css';

const AVATAR_TYPES = ['image/jpeg', 'image/png'] as const;
const AVATAR_MAX_BYTES = 5 * 1024 * 1024;
const PHONE_PATTERN = /^[0-9]{8,15}$/;

interface UserEditorDialogProps {
  open: boolean;
  user: AdminUser | null;
  onClose: () => void;
  onSave: (input: SaveAdminUser) => Promise<void>;
}

export function UserEditorDialog({ open, user, onClose, onSave }: UserEditorDialogProps) {
  const { t } = useTranslation('admin');
  const [firstName, setFirstName] = useState(user?.firstName ?? '');
  const [lastName, setLastName] = useState(user?.lastName ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [role, setRole] = useState<Role>(user?.role ?? 'driver');
  const [photo, setPhoto] = useState<string | null>(user?.avatarUrl ?? null);
  const [photoChanged, setPhotoChanged] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [errorKind, setErrorKind] = useState<UserManagementErrorKind | null>(null);
  const [saving, setSaving] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!firstName.trim()) nextErrors.firstName = t('users.validation.required');
    if (!lastName.trim()) nextErrors.lastName = t('users.validation.required');
    if (!email.trim()) nextErrors.email = t('users.validation.required');
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = t('users.validation.email');
    }
    if (!PHONE_PATTERN.test(phone.trim())) nextErrors.phone = t('users.validation.phone');
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const input: SaveAdminUser = {
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      role,
      ...(photoChanged ? { avatar: photo === null && user === null ? undefined : photo } : {}),
    };
    setSaving(true);
    setErrorKind(null);
    try {
      await onSave(input);
    } catch (error) {
      setErrorKind(error instanceof UserManagementError ? error.kind : 'unknown');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="lg"
      title={t(user ? 'users.form.editTitle' : 'users.form.createTitle')}
      description={t('users.form.description')}
    >
      <form className={styles.form} onSubmit={submit} noValidate>
        {errorKind && (
          <p role="alert" className={styles.error}>
            {t(`users.errors.${errorKind}`)}
          </p>
        )}
        <div className={styles.fields}>
          <TextField
            label={t('users.form.firstName')}
            autoComplete="given-name"
            required
            maxLength={80}
            value={firstName}
            error={errors.firstName}
            onChange={(event) => setFirstName(event.target.value)}
          />
          <TextField
            label={t('users.form.lastName')}
            autoComplete="family-name"
            required
            maxLength={80}
            value={lastName}
            error={errors.lastName}
            onChange={(event) => setLastName(event.target.value)}
          />
          <TextField
            label={t('users.form.email')}
            type="email"
            autoComplete="email"
            required
            maxLength={254}
            value={email}
            disabled={user !== null}
            error={errors.email}
            onChange={(event) => setEmail(event.target.value)}
          />
          {user && <p className={styles.hint}>{t('users.form.emailReadOnly')}</p>}
          <TextField
            label={t('users.form.phone')}
            type="tel"
            inputMode="numeric"
            autoComplete="tel"
            required
            maxLength={15}
            value={phone}
            error={errors.phone}
            onChange={(event) => setPhone(event.target.value)}
          />
          <SelectField
            label={t('users.form.role')}
            value={role}
            onChange={(event) => setRole(event.target.value as Role)}
          >
            <option value="admin">{t('users.roles.admin')}</option>
            <option value="driver">{t('users.roles.driver')}</option>
            <option value="maintenance">{t('users.roles.maintenance')}</option>
          </SelectField>
        </div>
        {role === 'driver' && <p className={styles.hint}>{t('users.form.driverAssignment')}</p>}
        <PhotoField
          label={t('users.form.photo')}
          takeLabel={t('users.form.takePhoto')}
          value={photo}
          accept="image/jpeg,image/png"
          maxBytes={AVATAR_MAX_BYTES}
          allowedTypes={AVATAR_TYPES}
          errorMessages={{
            not_image: t('users.validation.photoType'),
            too_large: t('users.validation.photoSize'),
          }}
          onChange={(next) => {
            setPhoto(next);
            setPhotoChanged(true);
          }}
        />
        <div className={styles.actions}>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            {t('users.form.cancel')}
          </Button>
          <Button type="submit" loading={saving}>
            {t(user ? 'users.form.save' : 'users.form.create')}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
