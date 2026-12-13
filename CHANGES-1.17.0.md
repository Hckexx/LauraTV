# LauraTV 1.17.0 (versionCode 23)

Servers
- Athena removed. New order: Helios, Apollo, Nyx, Selene, Hermes, Poseidon, Zeus, Hades, Erebus. Anime keeps VidCore (Erebus) first, then the same order.
- New server: Selene (BingeAPI). It claims to be ad-free; unproven, so it sits 4th. Reorder it from LauraAdmin if you like.
- Saved settings that still mention Athena are ignored safely.

Ads
- New ad shield for player pages (used in the normal player and in watch-together): drops requests/frames/scripts for known ad domains, makes invisible full-screen click traps click-through, hides ad containers.
- Never touches video. Skipped for Helios. Limits: it can only reach the player page itself, not frames nested inside a provider's page.
- "Block ads in players" switch in Profile. LauraAdmin can switch it off for everyone and add extra domains / CSS selectors without a new build.

UI
- Tab bar is now frosted glass (blur + tint + highlight edge). Install the blur module once: `npx expo install expo-blur`. Without it the bar is simply translucent.
