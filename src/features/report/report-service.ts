import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Application from 'expo-application';
import { supabaseHeaders } from '../../utils/supabase-headers';

// "Report a problem": sends the title, server and reason to LauraAdmin's Supabase (table app_reports).
// Only a random per-install id is attached. No name, email or location.

const URL_BASE = process.env.EXPO_PUBLIC_RELEASES_SUPABASE_URL?.trim();
const ANON_KEY = process.env.EXPO_PUBLIC_RELEASES_SUPABASE_ANON_KEY?.trim();
const KEY = 'lauratv.presence.deviceId';

export type ReportInput = {
  title: string;
  subtitle?: string | null;
  mediaType: string;
  mediaId: string | number;
  server: string;
  reason: string;
  message?: string;
};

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

export type ReportResult = 'sent' | 'limited' | 'failed';

export async function submitReport(input: ReportInput): Promise<ReportResult> {
  if (!URL_BASE || !ANON_KEY) return 'failed';
  try {
    const origin = new URL(URL_BASE).origin;
    const build = Number.parseInt(Application.nativeBuildVersion ?? '', 10);
    const res = await fetch(`${origin}/rest/v1/rpc/app_report`, {
      method: 'POST',
      headers: supabaseHeaders(ANON_KEY, { 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        p_device: await deviceId(),
        p_platform: 'android',
        p_version: Number.isFinite(build) ? build : null,
        p_title: input.title.slice(0, 160),
        p_subtitle: (input.subtitle ?? '').slice(0, 160),
        p_media_type: input.mediaType.slice(0, 16),
        p_media_id: String(input.mediaId).slice(0, 32),
        p_server: input.server.slice(0, 40),
        p_reason: input.reason.slice(0, 40),
        p_message: (input.message ?? '').slice(0, 500),
      }),
    });
    if (!res.ok) return 'failed';
    const out = (await res.json().catch(() => null)) as unknown;
    return out === 'limited' ? 'limited' : 'sent';
  } catch {
    return 'failed';
  }
}
