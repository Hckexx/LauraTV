# LauraTV 1.16.1 (versionCode 21)

Watch together
- Fixed "you are not in a cowatch room": the app now re-joins the room automatically whenever the connection drops and comes back (server restart, Render sleep, Wi-Fi/mobile switch, app in background).
- "Reconnecting to the room..." banner instead of a stale room.
- Chat messages typed while offline are queued and sent after re-join; a not-in-room error triggers one silent re-join + retry.
- Room server picker now only offers sync-capable servers: Apollo (default) and Hermes.
- Chat lives in server memory only; it disappears when the room closes.
