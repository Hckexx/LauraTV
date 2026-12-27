import { AppState } from 'react-native';
import { supabaseHeaders } from '../../utils/supabase-headers';

// Anonymous watch-time total for LauraAdmin. Sends only a number of seconds and the platform. No titles, no ids.
const URL_BASE = process.env.EXPO_PUBLIC_RELEASES_SUPABASE_URL?.trim();
const ANON_KEY = process.env.EXPO_PUBLIC_RELEASES_SUPABASE_ANON_KEY?.trim();

let lastPos: number | null = null
let lastAt = 0
let pending = 0
let sending = false

/** Call with the player position every time it updates. Only time that really played is counted. */
export function noteWatch(position: number) {
  const now = Date.now()
  if (lastPos !== null) {
    const moved = position - lastPos
    const wall = (now - lastAt) / 1000
    if (moved > 0 && moved <= 30 && moved <= wall * 1.5 + 2) pending += moved
  }
  lastPos = position
  lastAt = now
  if (pending >= 180) void flushWatch()
}

/** New video or episode: do not count the jump between two different positions. */
export function resetWatch() { lastPos = null }

export async function flushWatch(): Promise<void> {
  const secs = Math.floor(pending);
  if (!URL_BASE || !ANON_KEY || secs < 5 || sending) return;
  sending = true;
  pending -= secs;
  try {
    const r = await fetch(`${new URL(URL_BASE).origin}/rest/v1/rpc/report_watch`, {
      method: 'POST',
      headers: supabaseHeaders(ANON_KEY, { 'Content-Type': 'application/json' }),
      body: JSON.stringify({ p_platform: 'android', p_seconds: Math.min(secs, 1800) }),
    });
    if (!r.ok) pending += secs;
  } catch {
    pending += secs;
  } finally {
    sending = false;
    pending = Math.min(pending, 7200);
  }
}

AppState.addEventListener('change', (s) => {
  if (s !== 'active') void flushWatch();
});
setInterval(() => void flushWatch(), 5 * 60_000);
