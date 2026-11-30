/** Safe wrappers: storage can be unavailable (private mode, blocked cookies, SSR/tests). */
function safe(getStorage: () => Storage) {
  return {
    get(key: string): string | null {
      try {
        return getStorage().getItem(key);
      } catch {
        return null;
      }
    },
    set(key: string, value: string): void {
      try {
        getStorage().setItem(key, value);
      } catch {
        /* ignore */
      }
    },
    remove(key: string): void {
      try {
        getStorage().removeItem(key);
      } catch {
        /* ignore */
      }
    },
  };
}

export const persistentStorage = safe(() => window.localStorage);
export const sessionOnlyStorage = safe(() => window.sessionStorage);
