import { isCompanyId } from '@/shared/company/companies';
import { persistentStorage, sessionOnlyStorage } from '@/shared/lib/storage';
import { ROLES, type Session } from '../types';

const SESSION_KEY = 'urea.session';

// Sessions saved before roles or companies existed fail this check, so those users sign in again.
function isSession(value: unknown): value is Session {
  const v = value as Session | null;
  return (
    typeof v?.token === 'string' &&
    typeof v.user?.email === 'string' &&
    ROLES.includes(v.user.role) &&
    isCompanyId(v.user.companyId)
  );
}

export const sessionStore = {
  load(): Session | null {
    const raw = persistentStorage.get(SESSION_KEY) ?? sessionOnlyStorage.get(SESSION_KEY);
    if (!raw) return null;
    try {
      const parsed: unknown = JSON.parse(raw);
      return isSession(parsed) ? parsed : null;
    } catch {
      return null;
    }
  },

  /** `remember` keeps the session across browser restarts; otherwise it lasts for the tab. */
  save(session: Session, remember: boolean): void {
    this.clear();
    const target = remember ? persistentStorage : sessionOnlyStorage;
    target.set(SESSION_KEY, JSON.stringify(session));
  },

  clear(): void {
    persistentStorage.remove(SESSION_KEY);
    sessionOnlyStorage.remove(SESSION_KEY);
  },
};
