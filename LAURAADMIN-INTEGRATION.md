# LauraTV + LauraAdmin release integration

This mobile source is configured for the owner-controlled infrastructure only.

## Public mobile configuration
Set these in the mobile app build environment (public values only):

```env
EXPO_PUBLIC_API_BASE_URL=https://ibrax-server.onrender.com/api/v1
EXPO_PUBLIC_COWATCH_URL=https://laura-cowatch.onrender.com
EXPO_PUBLIC_COWATCH_PUBLIC_URL=https://laura-cowatch.onrender.com
EXPO_PUBLIC_RELEASES_SUPABASE_URL=https://yfouzsfqlymbyqovtrqk.supabase.co
EXPO_PUBLIC_RELEASES_SUPABASE_ANON_KEY=<Supabase anon/publishable key>
```

Never place the Supabase service-role key in an `EXPO_PUBLIC_*` variable or in the mobile bundle. LauraAdmin must use the authenticated owner session and the existing owner-only RLS policies to write `app_announcements`, `app_releases`, and upload APKs to the `laura-apks` bucket. LauraTV only reads active announcement/release records using the anon key.

## Release flow
1. Finish device testing and type checks.
2. Build the production APK with package `in.lauratv.app` and a versionCode greater than the last published release.
3. In LauraAdmin, upload to `laura-apks/android/<version_code>/LauraTV.apk`.
4. Save the public APK URL to `app_releases.apk_path`, then activate the release.
5. Verify update detection from an older installed build before distributing.

## Owner identity
The Info tab uses the supplied canonical `index.tsx` and lists only **Muhammed Usmaan Ibrahim T** as **Founder & Owner**. Do not add other founder/developer entries.

## Important limitation
LauraAdmin's source folder was not included in the uploaded LauraTV source archive, so this patch documents the shared contract and configures LauraTV's side. Apply/verify the matching settings in `C:\LauraAdmin` separately; no claim is made that the admin APK was modified by this patch.

## Live user counts (v1.14.0+)
LauraTV sends an anonymous heartbeat (random install id, platform, build number) every 2 minutes while open, via `src/features/presence/PresenceReporter.tsx`, to the `app_heartbeat` Supabase function. LauraAdmin reads totals through the owner-only `admin_stats()` function. Run `migration_003_presence.sql` from the LauraAdmin repo first.
