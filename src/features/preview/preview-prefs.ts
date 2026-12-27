import { useSyncExternalStore } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

/** "Autoplay trailers" on movie and series pages. On by default. Turn it off to save data. */
const KEY = '@laura_preview_v1';
type Prefs = { on: boolean; sound: boolean };

let prefs: Prefs = { on: true, sound: false };
let loaded = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

async function ensureLoaded() {
  if (loaded) return;
  loaded = true;
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<Prefs>;
      prefs = { on: p.on !== false, sound: p.sound === true };
      emit();
    }
  } catch {
    // defaults
  }
}

function update(patch: Partial<Prefs>) {
  prefs = { ...prefs, ...patch };
  emit();
  void AsyncStorage.setItem(KEY, JSON.stringify(prefs)).catch(() => {});
}

export const setPreviewOn = (on: boolean) => update({ on });
export const setPreviewSound = (sound: boolean) => update({ sound });

export function usePreviewPrefs(): Prefs {
  void ensureLoaded();
  return useSyncExternalStore(
    (l) => { listeners.add(l); return () => { listeners.delete(l); }; },
    () => prefs,
    () => prefs,
  );
}
