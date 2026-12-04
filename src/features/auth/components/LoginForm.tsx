import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Alert, Button, Checkbox, TextField } from '@/shared/components';
import { AuthError, type AuthErrorCode } from '../errors';
import { loginSchema, newPasswordSchema, type LoginFormValues, type NewPasswordFormValues } from '../schemas/loginSchema';
import { useAuth } from '../state/useAuth';
import type { PasswordChangeChallenge } from '../types';
import { PasswordField } from './PasswordField';
import styles from './LoginForm.module.css';

type ValidationKey = `validation.${
  'emailRequired' | 'emailInvalid' | 'passwordRequired' | 'passwordPolicy' | 'confirmPasswordRequired' | 'passwordMismatch'
}`;

export function LoginForm({ onSuccess }: { onSuccess: () => void }) {
  const { t } = useTranslation('auth');
  const { login, completeNewPassword } = useAuth();
  const [errorCode, setErrorCode] = useState<AuthErrorCode | null>(null);
  const [challenge, setChallenge] = useState<PasswordChangeChallenge | null>(null);
  const [challengeErrorCode, setChallengeErrorCode] = useState<AuthErrorCode | null>(null);
  const [rememberAfterPasswordChange, setRememberAfterPasswordChange] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '', rememberMe: false },
  });
  const {
    register: registerNewPassword,
    handleSubmit: handleNewPasswordSubmit,
    reset: resetNewPassword,
    formState: { errors: newPasswordErrors, isSubmitting: isChangingPassword },
  } = useForm<NewPasswordFormValues>({
    resolver: zodResolver(newPasswordSchema),
    defaultValues: { newPassword: '', confirmPassword: '' },
  });

  const onSubmit = handleSubmit(async ({ email, password, rememberMe }) => {
    setErrorCode(null);
    try {
      const result = await login({ email, password }, rememberMe);
      if (result.kind === 'authenticated') {
        onSuccess();
        return;
      }
      setRememberAfterPasswordChange(rememberMe);
      setValue('password', '');
      setChallenge(result.challenge);
      setChallengeErrorCode(null);
      resetNewPassword();
    } catch (error) {
      setErrorCode(error instanceof AuthError ? error.code : 'unknown');
    }
  });

  const onNewPasswordSubmit = handleNewPasswordSubmit(async ({ newPassword }) => {
    if (!challenge) return;
    setChallengeErrorCode(null);
    try {
      await completeNewPassword(challenge, newPassword, rememberAfterPasswordChange);
      onSuccess();
    } catch (error) {
      setChallengeErrorCode(error instanceof AuthError ? error.code : 'unknown');
    }
  });

  const fieldError = (message?: string) => (message ? t(message as ValidationKey) : undefined);

  if (challenge) {
    return (
      <form className={styles.form} onSubmit={onNewPasswordSubmit} noValidate>
        <h2>{t('passwordChange.title')}</h2>
        <p>{t('passwordChange.subtitle')}</p>
        <p>{t('passwordChange.requirements')}</p>
        {challengeErrorCode && <Alert>{t(`errors.${challengeErrorCode}`)}</Alert>}

        <PasswordField
          label={t('passwordChange.fields.newPassword.label')}
          placeholder={t('passwordChange.fields.newPassword.placeholder')}
          autoComplete="new-password"
          error={fieldError(newPasswordErrors.newPassword?.message)}
          {...registerNewPassword('newPassword')}
        />

        <PasswordField
          label={t('passwordChange.fields.confirmPassword.label')}
          placeholder={t('passwordChange.fields.confirmPassword.placeholder')}
          autoComplete="new-password"
          error={fieldError(newPasswordErrors.confirmPassword?.message)}
          {...registerNewPassword('confirmPassword')}
        />

        <Button type="submit" fullWidth loading={isChangingPassword}>
          {isChangingPassword ? t('passwordChange.submitting') : t('passwordChange.submit')}
        </Button>
        <Button
          type="button"
          variant="ghost"
          fullWidth
          onClick={() => {
            setChallenge(null);
            setChallengeErrorCode(null);
            resetNewPassword();
          }}
        >
          {t('passwordChange.backToSignIn')}
        </Button>
      </form>
    );
  }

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
