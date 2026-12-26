/** Release notes shown once after an update. Add a new entry for each release worth announcing. */
export const WHATS_NEW: Record<string, { title: string; points: string[] }> = {
  '1.22.0': {
    title: 'What’s new in 1.22',
    points: [
      'Search now finds titles even with a typo, like “akasamlo” for “Aakasamlo”.',
      'Servers are in a new order: Selene first, then Helios.',
      'Switching servers automatically is off by default. You can turn it on in Settings.',
      'A calmer “slow connection” notice instead of server messages.',
    ],
  },
};
