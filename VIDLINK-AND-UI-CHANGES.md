# LauraTV implementation notes

- VidLink (`https://vidlink.pro`) remains in the provider registry for movie and TV episodes.
- VidLink `PLAYER_EVENT` events and direct event payloads feed the existing progress parser; messages are accepted only from the exact `vidlink.pro` hostname.
- Continue Watching resume uses `startAt`.
- Main tab order is Home (discovery + Continue Watching), Search, Together, Info. Movies/TV internal routes remain hidden from the tab bar.
- Tab and stack transitions use a subtle fade. Home poster cards have softer corners and clearer metadata.
- Info screen `app/(tabs)/index.tsx` is preserved from the uploaded source, including only the supplied owner identity.
- Package/bundle identifier updated to `in.lauratv.app`; Android versionCode incremented to 6. This is a source patch only, not a production APK.
- Defaults now use `https://laura-cowatch.onrender.com` and the user-owned Render API.

## UI patch v3 (Classic layout, v1 palette)

- Layout is the v2 "classic" UI (flat posters, small radii, no card chrome) with the original v1 amber-on-blue-black palette (`src/theme/colors.ts` is v1's file unchanged).
- Home opens with a featured title (backdrop, short synopsis, Play / Details) taken from the first Trending row; replaces the old text intro.
- Tab bar is now docked to the bottom edge instead of floating, so it no longer covers the end of scrollable screens; it respects the device safe area.
- Movie/TV detail pages: real fade from backdrop into the page (`FadeOverlay`, no extra dependency), sentence-case section headings (Overview, Cast, Seasons, More like this), tighter radii to match the home cards.
- Posters and Continue Watching cards get a 1px hairline edge so dark artwork doesn't dissolve into the background; Continue Watching radius matches the rest.

## v1.6.0 (versionCode 7)

- Search tab rebuilt as single-column rows (poster, title, year, rating, short synopsis, My List bookmark). Typing filters All / Movies / Series; before typing it shows genre chips and a numbered Trending / Top rated list.
- Movie and TV pages: floating round back button over the backdrop, more breathing room, "More like this" is now a horizontal poster row.
- Tab bar gets a short amber indicator above the active icon; header is lighter (no icon backgrounds, hairline divider).
- Home: taller featured banner, larger posters, wider gaps between rows.
- Removed the remaining development `console.log` calls from the Together code.
- Info screen footer now shows the real app version.

## v1.7.0 (versionCode 8)

- Home: the featured banner is now a swipeable carousel of up to five trending titles with page dots; it advances by itself every ~6.5 s and a manual swipe restarts the timer.
- TV pages: an inline Episodes section (season chips, still thumbnail, runtime, synopsis, progress bar and "Resume" on the episode you're partway through). Tapping an episode plays it directly.
- Player: "Up next" card under the video, plus a Next episode button over the player when an episode ends. Rolls over to the next season automatically.
- Release: ready-made `.env`, `plugins/with-release-signing.js` and `SETUP-AND-RELEASE.md` (own keystore, signed APK, per-release steps).

## v1.8.0

- New default server **Vidbolt** (`vidbolt.pro`): movies, TV and MAL anime (`getUrl(id, 'mal', _, episode)` -> `/anime/mal/{id}/{ep}`). Amber theme, `autoPlay` and `mobileSheets` are set automatically.
- Vidbolt is embedded as an iframe in a host page (as documented). Events `play / pause / timeupdate / durationchange / ended` feed Continue Watching, resume uses `startAt`.
- `mobile-panel` events open a native bottom sheet (`src/features/player/VidboltMobileSheet.tsx`) with tabs; choosing a row sends `mobile-option` back to the player.
- Home posters are smaller (about 116px wide, tighter rows). Server chips and player cards restyled; colours unchanged.
- Resume no longer forces the old provider; Vidbolt opens by default, position is still restored.

## v1.9.0

- **Rename:** the Vidbolt server is shown to users as **Helios** (internal id stays `vidbolt`).
- **Anime tab:** Jikan (MyAnimeList) rows - Airing Now, Seasonal (Winter/Spring/Summer/Fall picker), Top Rated, Most Popular, Coming Soon. Detail screen `app/anime/[malId].tsx` with a paged episode list; playback uses Helios `/anime/mal/{id}/{ep}`. Jikan calls are rate limited in `src/services/jikan/client.ts`.
- **Auto-fallback:** on load error, HTTP error or a Helios player that never reports `ready` within 20s, the player shows "Switching server..." and moves to the next server, keeping the playback position. After every server has failed it shows the retry screen.
- **Home:** shimmer skeletons, hero with parallax, Ken Burns zoom, genre chips and a My List button, "Browse by Genre" strip.
- **Browse:** `app/browse.tsx` (Movies/Series genre grid) and `app/genre/[type]/[id].tsx`.
- **Long-press** any poster for Play / My List / Details / Watch Together (`QuickActionsProvider`).
- **Haptics** on tabs, Play and My List via `expo-haptics` (wrapped so a missing module never crashes).
- **Icons:** custom SVG set (`src/components/common/Icon.tsx`) used for tabs, header, Info screen and sheets. New dependencies: `expo-haptics`, `react-native-svg` - run `npx expo install expo-haptics react-native-svg` and rebuild the dev client.

## v1.9.1

- Anime data now comes from the LauraTV server (`/api/v1/anime/*`, see the server's `ANIME-API.md`) and falls back to Jikan directly if the server is asleep or not yet updated.
- Fixed: the direct Jikan client had no timeout, so one hung request could leave every Anime row loading forever.
