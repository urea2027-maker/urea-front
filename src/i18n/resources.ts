import enAuth from './locales/en/auth.json';
import enCommon from './locales/en/common.json';
import esAuth from './locales/es/auth.json';
import esCommon from './locales/es/common.json';
import ptAuth from './locales/pt/auth.json';
import ptCommon from './locales/pt/common.json';

// One entry per language. To add a namespace, add its JSON per language here and in `languages.ts`.
export const resources = {
  es: { common: esCommon, auth: esAuth },
  pt: { common: ptCommon, auth: ptAuth },
  en: { common: enCommon, auth: enAuth },
} as const;
