/**
 * Prototype studio: where you were (product, MyCPE screen, switches) survives a page reload, such as one after a code
 * change, so the app doesn't start over at the splash and "View this app as". Lives for the browser tab only; the
 * MyCPE Restart button clears it. Storage can be unavailable (private mode, blocked site data): then nothing is kept.
 */
const PREFIX = 'studio.';

export const readSession = <T>(key: string): T | undefined => {
  try {
    const raw = window.sessionStorage.getItem(PREFIX + key);
    return raw === null ? undefined : (JSON.parse(raw) as T);
  } catch {
    return undefined;
  }
};

export const writeSession = (key: string, value: unknown) => {
  try {
    if (value === undefined) window.sessionStorage.removeItem(PREFIX + key);
    else window.sessionStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    /* not kept */
  }
};

/** Forgets every key starting with `group` (e.g. 'mc.' for the MyCPE app) */
export const clearSession = (group: string) => {
  try {
    const s = window.sessionStorage;
    Object.keys(s)
      .filter((k) => k.startsWith(PREFIX + group))
      .forEach((k) => s.removeItem(k));
  } catch {
    /* nothing kept */
  }
};
