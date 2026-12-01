import enAdmin from './locales/en/admin.json';
import enAuth from './locales/en/auth.json';
import enCommon from './locales/en/common.json';
import enDriver from './locales/en/driver.json';
import enFleet from './locales/en/fleet.json';
import esAdmin from './locales/es/admin.json';
import esAuth from './locales/es/auth.json';
import esCommon from './locales/es/common.json';
import esDriver from './locales/es/driver.json';
import esFleet from './locales/es/fleet.json';
import ptAdmin from './locales/pt/admin.json';
import ptAuth from './locales/pt/auth.json';
import ptCommon from './locales/pt/common.json';
import ptDriver from './locales/pt/driver.json';
import ptFleet from './locales/pt/fleet.json';

// One entry per language. To add a namespace, add its JSON per language here and in `languages.ts`.
export const resources = {
  es: { common: esCommon, auth: esAuth, fleet: esFleet, admin: esAdmin, driver: esDriver },
  pt: { common: ptCommon, auth: ptAuth, fleet: ptFleet, admin: ptAdmin, driver: ptDriver },
  en: { common: enCommon, auth: enAuth, fleet: enFleet, admin: enAdmin, driver: enDriver },
} as const;
