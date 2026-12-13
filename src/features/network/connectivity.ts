import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

// Dependency-free online check: a tiny request to a well-known 204 endpoint.
// Two misses in a row are needed before we say "offline", so a single hiccup never flashes a banner.
const PROBE_URL = 'https://clients3.google.com/generate_204';
const INTERVAL_MS = 20_000;

let online = true;
let misses = 0;
let timer: ReturnType<typeof setInterval> | null = null;
const listeners = new Set<() => void>();

const set = (next: boolean) => {
  if (next === online) return;
  online = next;
  listeners.forEach((l) => l());
};

export async function probeConnectivity(): Promise<boolean> {
  const controller = new AbortController();
  const abort = setTimeout(() => controller.abort(), 4000);
  try {
    await fetch(PROBE_URL, { method: 'HEAD', cache: 'no-store', signal: controller.signal });
    misses = 0;
    set(true);
    return true;
  } catch {
    misses += 1;
    if (misses >= 2) set(false);
    return misses < 2;
  } finally {
    clearTimeout(abort);
  }
}

function start() {
  if (timer) return;
  void probeConnectivity();
  timer = setInterval(() => void probeConnectivity(), INTERVAL_MS);
}
function stop() {
  if (timer) clearInterval(timer);
  timer = null;
}

let wired = false;
function wire() {
  if (wired) return;
  wired = true;
  if (AppState.currentState === 'active') start();
  AppState.addEventListener('change', (s) => (s === 'active' ? start() : stop()));
}

const subscribe = (l: () => void) => {
  wire();
  listeners.add(l);
  return () => listeners.delete(l);
};

export const useOnline = (): boolean => useSyncExternalStore(subscribe, () => online, () => true);
