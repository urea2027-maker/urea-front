export const SUPPORTED_LANGUAGES = ['es', 'pt', 'en'] as const;
export type Language = (typeof SUPPORTED_LANGUAGES)[number];

export const DEFAULT_LANGUAGE: Language = 'es';
export const LANGUAGE_STORAGE_KEY = 'urea.lang';

export const NAMESPACES = ['common', 'auth', 'fleet', 'admin', 'driver', 'maintenance'] as const;
export const DEFAULT_NAMESPACE = 'common';
