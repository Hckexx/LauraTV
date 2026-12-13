# LauraTV 1.18.0 (versionCode 24)

Servers
- New server: Iris. Movies, series and anime. Amber accent, own Next button hidden, resumes where you stopped.
- Anime on Iris plays straight from the MAL id, so it no longer waits for (or depends on) the TMDB mapping. Sub / Dub switch under the server list (remembered).
- Helios also plays anime straight from the MAL id now.
- New order: Iris, Selene, Helios, Apollo, Nyx, VidCore, Hermes, Poseidon, Zeus, Hades. Anime: Iris, VidCore, Selene, Helios, Apollo, ...
- Iris runs with the ad shield like the other servers (blocks pop-up windows, known ad domains, click traps).

UI
- Tab bar tint is stronger so it stays readable over bright posters.

Under the hood
- Supabase calls now work with either the legacy anon key or the new publishable key (sb_publishable_...).
