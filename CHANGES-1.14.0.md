# LauraTV 1.14.0 (versionCode 16)

## Anime now plays through TMDB
- The anime tab, cards, schedule, seasonal rows and detail pages are unchanged (MAL data via Jikan, AniList backup).
- Play asks the LauraTV server (`/anime/:malId/tmdb?episode=N`, ibrax server v1.3) which TMDB title, season and
  episode that is, then plays it on the TMDB servers. Helios (MAL-based) is no longer used for anime.
- Anime server order: Erebus (= VidCore, default), Apollo, Athena, Hermes, Poseidon, Zeus, Hades, Nyx (= CineSrc).
- If the server cannot confirm the match you see "Can't play this one yet" (never the wrong show).
- Continue Watching for anime is still stored by MAL id and episode.

## New server: Nyx (CineSrc)
- `cinesrc.st` for movies, TV and anime. Resume via `t=`, exact-second progress from `cinesrc:timeupdate`.
  `autonext=false` so the app owns "Next episode".
- VidCore (Erebus) links now carry the amber theme and autoplay.

## Removed
- Laura Player (native player), the Laura Source wiring, its scripts and docs.
- The animated splash overlay. The native splash (new L + red glow image) remains.

## Kept from 1.11.0 to 1.13.0
- No auto-switching of servers: Retry / Try another server, remembered server per title, search recents + Anime
  filter, mark-as-watched, build scripts (`scripts\build-apk.ps1`, `scripts\setup-android-sdk.ps1`).
