import React from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Application from 'expo-application';
import { supabaseHeaders } from '../../utils/supabase-headers';

// Anonymous "active users" heartbeat. Sends a random per-install id,
// platform and build number to LauraAdmin's Supabase. No personal data.

const URL_BASE = process.env.EXPO_PUBLIC_RELEASES_SUPABASE_URL?.trim();
const ANON_KEY = process.env.EXPO_PUBLIC_RELEASES_SUPABASE_ANON_KEY?.trim();
const KEY = 'lauratv.presence.deviceId';
const INTERVAL_MS = 2 * 60 * 1000;

function uuid(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

async function deviceId(): Promise<string> {
  try {
    const existing = await AsyncStorage.getItem(KEY);
    if (existing) return existing;
    const id = uuid();
    await AsyncStorage.setItem(KEY, id);
    return id;
  } catch {
    return uuid();
  }
}

async function beat(): Promise<void> {
  if (!URL_BASE || !ANON_KEY) return;
  try {
    const origin = new URL(URL_BASE).origin;
    const build = Number.parseInt(Application.nativeBuildVersion ?? '', 10);
    await fetch(`${origin}/rest/v1/rpc/app_heartbeat`, {
      method: 'POST',
      headers: supabaseHeaders(ANON_KEY, { 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        p_device: await deviceId(),
        p_platform: 'android',
        p_version: Number.isFinite(build) ? build : null,
      }),
    });
  } catch {
    // Never let analytics affect the app.
  }
}

export function PresenceReporter(): null {
  React.useEffect(() => {
    let timer: ReturnType<typeof setInterval> | null = null;
    const start = () => {
      void beat();
      if (!timer) timer = setInterval(() => void beat(), INTERVAL_MS);
    };
    const stop = () => {
      if (timer) clearInterval(timer);
      timer = null;
    };
    if (AppState.currentState === 'active') start();
    const sub = AppState.addEventListener('change', (s) =>
      s === 'active' ? start() : stop(),
    );
    return () => {
      sub.remove();
      stop();
    };
  }, []);
  return null;
}
