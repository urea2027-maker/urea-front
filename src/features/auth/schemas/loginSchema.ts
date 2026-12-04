import { z } from 'zod';

/** Messages are i18n keys under `auth:validation.*`, translated by the form. */
export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'validation.emailRequired')
    .pipe(z.email('validation.emailInvalid')),
  password: z.string().min(1, 'validation.passwordRequired'),
  rememberMe: z.boolean(),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export const newPasswordSchema = z.object({
  newPassword: z.string().max(256, 'validation.passwordPolicy').refine(
    (password) => password.length >= 12 && /[a-z]/.test(password) && /[A-Z]/.test(password) &&
      /[0-9]/.test(password) && /[^A-Za-z0-9]/.test(password),
    'validation.passwordPolicy',
  ),
  confirmPassword: z.string().min(1, 'validation.confirmPasswordRequired'),
}).refine((values) => values.newPassword === values.confirmPassword, {
  message: 'validation.passwordMismatch',
  path: ['confirmPassword'],
});

export type NewPasswordFormValues = z.infer<typeof newPasswordSchema>;
