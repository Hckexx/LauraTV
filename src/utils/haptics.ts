// Thin wrapper so a missing native module never crashes a tap.
type HapticsModule = typeof import('expo-haptics');
let mod: HapticsModule | null | undefined;

const load = (): HapticsModule | null => {
  if (mod !== undefined) return mod;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    mod = require('expo-haptics') as HapticsModule;
  } catch {
    mod = null;
  }
  return mod;
};

const run = (fn: (h: HapticsModule) => Promise<void>) => {
  const h = load();
  if (!h) return;
  try {
    void fn(h).catch(() => {});
  } catch {
    /* ignore */
  }
};

export const haptic = {
  /** Tabs, chips, small toggles. */
  tap: () => run((h) => h.selectionAsync()),
  /** Primary buttons (Play, Add to List). */
  light: () => run((h) => h.impactAsync(h.ImpactFeedbackStyle.Light)),
  /** Long-press menus. */
  medium: () => run((h) => h.impactAsync(h.ImpactFeedbackStyle.Medium)),
  success: () => run((h) => h.notificationAsync(h.NotificationFeedbackType.Success)),
};
