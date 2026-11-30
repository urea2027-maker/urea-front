type AuthMode = 'mock' | 'http';

export const env = {
  apiUrl: (import.meta.env.VITE_API_URL as string | undefined) ?? '',
  authMode: ((import.meta.env.VITE_AUTH_MODE as string | undefined) ?? 'mock') as AuthMode,
} as const;
