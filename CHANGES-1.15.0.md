# LauraTV 1.15.0

- **Anime mapping**: the app now waits and retries on its own (up to ~50s) while the server's anime index warms up, instead of showing "Can't play this one yet". Failed answers are no longer cached for 30 minutes.
- **Refresh button** on the SERVERS row and over the player (also in fullscreen). Reloads the current server and resumes at the same position.
- **Clearer failures**: the error card names the server, shows the cause (for example HTTP 403), says when you are offline, and offers a one-tap "Try <next server>". Nothing switches automatically.
- **Offline pill** under the status bar when the internet is down.
- **Notifications**: bell in the header with an amber dot for unread, and an inbox page (newest first, dates, "new" highlight). Info announcements go only to the inbox; warnings still pop up at launch; maintenance still blocks the app.
- **Player log** for diagnosing slow servers (VidBolt): on the watch screen, long-press the word SERVERS to see the last events. Screenshot it and send it over.
- Anonymous active-user heartbeat (see LAURAADMIN-INTEGRATION.md).

Needs the Supabase migrations 002, 003 and 004 from LauraAdmin (004 adds scheduled announcements).
