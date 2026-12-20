# LauraTV 1.20.0 (build 27)

- **Share**: share a movie / series / anime from the title page or the long-press menu. The link opens the title on the website.
- **Smarter search**: year filter (2020s / 2010s / Older), a 7+ rating filter, and a "Surprise me" button on the empty search screen.
- **Report a problem**: a button under the player. Sends the title, server and reason to LauraAdmin (new Reports screen). Needs `migration_009_reports.sql`.
- **Picture-in-picture**: put the video in fullscreen, then press Home - it keeps playing in a small floating window (Android 12+).
- Build script no longer skips `modules\*\android` (needed for the new PiP module).
