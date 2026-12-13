import AsyncStorage from '@react-native-async-storage/async-storage';
import { colors } from './colors';
import { bumpThemeVersion } from './themed';

export type ThemePreset = 'amber' | 'crimson' | 'ocean';

export const THEME_PRESETS: Record<ThemePreset, { label: string; accent: string; muted: string; border: string; glow: string; background: string; surface: string; raised: string; elevated: string; card: string; input: string }> = {
  amber: {
    label: 'Champagne',
    accent: '#e5b869',
    muted: 'rgba(229, 184, 105, 0.15)',
    border: 'rgba(229, 184, 105, 0.3)',
    glow: 'rgba(229, 184, 105, 0.12)',
    background: '#0d0f12',
    surface: '#13171c',
    raised: '#1a1f26',
    elevated: '#222832',
    card: '#111419',
    input: '#0c0f13',
  },
  crimson: {
    label: 'Crimson',
    accent: '#fb7185',
    muted: 'rgba(251, 113, 133, 0.14)',
    border: 'rgba(251, 113, 133, 0.3)',
    glow: 'rgba(251, 113, 133, 0.12)',
    background: '#100d12',
    surface: '#19131a',
    raised: '#211820',
    elevated: '#2a1f29',
    card: '#150f16',
    input: '#0e0b10',
  },
  ocean: {
    label: 'Arctic',
    accent: '#72c8e8',
    muted: 'rgba(114, 200, 232, 0.14)',
    border: 'rgba(114, 200, 232, 0.3)',
    glow: 'rgba(114, 200, 232, 0.12)',
    background: '#0b1015',
    surface: '#111a21',
    raised: '#17232c',
    elevated: '#1e2d38',
    card: '#0e161c',
    input: '#0a0f13',
  },
};

function hexToOverlay(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, 0.85)`;
}

const STORAGE_KEY = '@lauratv/theme-preset';
let activePreset: ThemePreset = 'amber';
const themeListeners = new Set<(preset: ThemePreset) => void>();

export function subscribeThemeChanges(listener: (preset: ThemePreset) => void): () => void {
  themeListeners.add(listener);
  return () => themeListeners.delete(listener);
}

export function getActiveThemePreset(): ThemePreset {
  return activePreset;
}

export function applyThemePreset(preset: ThemePreset) {
  const selected = THEME_PRESETS[preset] ?? THEME_PRESETS.amber;
  const next: ThemePreset = preset in THEME_PRESETS ? preset : 'amber';
  const changed = next !== activePreset;
  activePreset = next;
  colors.accent.primary = selected.accent;
  colors.accent.hover = selected.accent;
  colors.accent.light = selected.accent;
  colors.accent.muted = selected.muted;
  colors.accent.border = selected.border;
  colors.accent.glow = selected.glow;
  colors.border.accent = selected.border;
  colors.bg.base = selected.background;
  colors.bg.surface = selected.surface;
  colors.bg.raised = selected.raised;
  colors.bg.elevated = selected.elevated;
  colors.bg.card = selected.card;
  colors.bg.input = selected.input;
  colors.bg.skeleton = selected.surface;
  colors.bg.overlay = hexToOverlay(selected.background);
  // Re-applying the same theme must not repaint the app (that would loop on screens that call load on mount).
  if (changed) {
    bumpThemeVersion();
    themeListeners.forEach(listener => listener(activePreset));
  }
}

export async function loadThemePreset(): Promise<ThemePreset> {
  try {
    const stored = await AsyncStorage.getItem(STORAGE_KEY);
    const preset = stored && stored in THEME_PRESETS ? stored as ThemePreset : 'amber';
    applyThemePreset(preset);
    return preset;
  } catch {
    applyThemePreset('amber');
    return 'amber';
  }
}

export async function saveThemePreset(preset: ThemePreset): Promise<void> {
  applyThemePreset(preset);
  try {
    await AsyncStorage.setItem(STORAGE_KEY, preset);
  } catch {
    // Keep the current session theme even if persistence is unavailable.
  }
}
