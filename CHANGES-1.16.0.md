# LauraTV 1.16.0 · Connected to LauraAdmin

## Theme fix (the big one)
- Themes now apply to **every** screen immediately. Before, each screen froze its colours when the app started, so only a few
  screens (and the profile page) changed. Styles are now rebuilt when the theme changes (`src/theme/themed.ts`), the navigator
  re-renders, and the saved theme loads before the first frame so there is no flash.
- Each theme now defines the full set of backgrounds (base, surface, raised, elevated, card, input), not just two.
- Accent-tinted surfaces in rooms, details pages and the watch-together player follow the accent too.

## Controlled from LauraAdmin
- **Players:** the on/off switches and order you set in LauraAdmin > Servers > Players (Android app) apply to the watch page and
  to the watch-together server picker. At least one server always stays on. Cached, so it works offline.
- **Announcement audience:** announcements set to "Website" no longer show in the app. "Everyone" and "Android app" do.
- **Optional vs mandatory updates:** mark a release *Mandatory* in LauraAdmin to block old versions (as before). Otherwise people
  get a dismissible "Update available" sheet once per release. The update button now opens the release's APK link
  (your GitHub release), falling back to the download page.
- **Maintenance** clears itself within ~45 s of you turning it off and shows the expected time when you set an end.
  A network blip no longer drops an active maintenance screen.

## Redesigned
- Maintenance screen (pulse animation, countdown, auto-checking), announcement popup, update sheet.

## Profile
- New "Your name" field. It pre-fills the name in watch-together rooms.

## Needs on the database (LauraAdmin v1.4 migrations 005 and 006)
Without them everything still works: the app falls back to its defaults.

Version 1.16.0, Android versionCode 20.
