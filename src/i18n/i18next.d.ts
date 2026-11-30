import 'i18next';
import type { DEFAULT_NAMESPACE } from './languages';
import type { resources } from './resources';

// Makes `t('auth:title')` type-safe: Spanish is the reference language.
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: typeof DEFAULT_NAMESPACE;
    resources: (typeof resources)['es'];
  }
}
