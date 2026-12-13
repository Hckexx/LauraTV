# LauraTV 1.16.2 (versionCode 22)

Watch together
- Works with the new in-memory cowatch server (v2). Nothing is stored in a database; chat and rooms disappear when the room closes.
- Only Apollo is offered in rooms (best sync, plus voice/video/chat).
- The app wakes the room server as soon as you open the Watch tab or a room, and waits up to 45 s before reporting a timeout (Render free tier needs ~40 s after sleeping).
- Friendlier message while the server is waking.
