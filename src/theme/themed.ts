/**
 * Theme-aware styles.
 *
 * StyleSheet.create() at module level freezes colour values the moment the file loads, so changing the theme
 * only repainted screens that happened to re-read `colors`. `themedStyles(() => StyleSheet.create({...}))` keeps
 * the same `styles.foo` syntax but rebuilds the sheet whenever the theme version changes.
 */
let version = 0;
const listeners = new Set<() => void>();

export const getThemeVersion = () => version;
export function bumpThemeVersion() {
  version += 1;
  listeners.forEach((l) => l());
}
export function subscribeThemeVersion(l: () => void) {
  listeners.add(l);
  return () => { listeners.delete(l); };
}

export function themedStyles<T extends object>(factory: () => T): T {
  let cache: T | null = null;
  let builtFor = -1;
  const sheet = (): T => {
    if (!cache || builtFor !== version) {
      cache = factory();
      builtFor = version;
    }
    return cache;
  };
  return new Proxy({} as T, {
    get: (_t, key) => (sheet() as Record<string | symbol, unknown>)[key],
    has: (_t, key) => key in sheet(),
    ownKeys: () => Reflect.ownKeys(sheet()),
    getOwnPropertyDescriptor: (_t, key) => {
      const d = Reflect.getOwnPropertyDescriptor(sheet(), key);
      return d ? { ...d, configurable: true } : undefined;
    },
  });
}
