type Listener = (event: { matches: boolean }) => void;

const listeners = new Set<Listener>();
let prefersDark = false;

/** Controllable `window.matchMedia` for jsdom (it does not implement it). */
export function resetMatchMedia(): void {
  prefersDark = false;
  listeners.clear();

  window.matchMedia = ((query: string) => ({
    get matches() {
      return query.includes('prefers-color-scheme: dark') ? prefersDark : false;
    },
    media: query,
    onchange: null,
    addEventListener: (_: string, listener: Listener) => listeners.add(listener),
    removeEventListener: (_: string, listener: Listener) => listeners.delete(listener),
    addListener: () => undefined,
    removeListener: () => undefined,
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
}

/** Simulates the OS switching between light and dark. */
export function setSystemDark(value: boolean): void {
  prefersDark = value;
  listeners.forEach((listener) => listener({ matches: value }));
}
