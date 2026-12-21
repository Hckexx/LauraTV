// Phone app: Expo reads EXPO_PUBLIC_* at build time.
export const syncEnv = () => ({
  url: process.env.EXPO_PUBLIC_RELEASES_SUPABASE_URL?.trim() ?? '',
  key: process.env.EXPO_PUBLIC_RELEASES_SUPABASE_ANON_KEY?.trim() ?? '',
});
export const SYNC_PLATFORM = 'android';
