import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Alert, Button, Checkbox, TextField } from '@/shared/components';
import { AuthError, type AuthErrorCode } from '../errors';
import { loginSchema, type LoginFormValues } from '../schemas/loginSchema';
import { useAuth } from '../state/useAuth';
import { PasswordField } from './PasswordField';
import styles from './LoginForm.module.css';

type ValidationKey = `validation.${'emailRequired' | 'emailInvalid' | 'passwordRequired'}`;

export function LoginForm({ onSuccess }: { onSuccess: () => void }) {
  const { t } = useTranslation('auth');
  const { login } = useAuth();
  const [errorCode, setErrorCode] = useState<AuthErrorCode | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '', rememberMe: false },
  });

  const onSubmit = handleSubmit(async ({ email, password, rememberMe }) => {
    setErrorCode(null);
    try {
      await login({ email, password }, rememberMe);
      onSuccess();
    } catch (error) {
      setErrorCode(error instanceof AuthError ? error.code : 'unknown');
    }
  });

  const fieldError = (message?: string) => (message ? t(message as ValidationKey) : undefined);

  return (
    <form className={styles.form} onSubmit={onSubmit} noValidate>
      {errorCode && <Alert>{t(`errors.${errorCode}`)}</Alert>}

      <TextField
        label={t('fields.email.label')}
        placeholder={t('fields.email.placeholder')}
        type="email"
        inputMode="email"
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        error={fieldError(errors.email?.message)}
        {...register('email')}
      />

      <PasswordField
        label={t('fields.password.label')}
        placeholder={t('fields.password.placeholder')}
        autoComplete="current-password"
        error={fieldError(errors.password?.message)}
        {...register('password')}
      />

      <Checkbox label={t('rememberMe')} {...register('rememberMe')} />

      <Button type="submit" fullWidth loading={isSubmitting}>
        {isSubmitting ? t('submitting') : t('submit')}
      </Button>
    </form>
  );
}
