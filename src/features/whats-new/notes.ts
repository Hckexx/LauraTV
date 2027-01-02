/** Release notes shown once after an update. Add a new entry for each release worth announcing. */
export const WHATS_NEW: Record<string, { title: string; points: string[] }> = {
  '1.26.0': {
    title: 'What’s new in 1.26',
    points: ['A new floating tab bar: frosted glass, a highlight that slides between tabs, and a little spring when you switch.'],
  },
  '1.25.2': {
    title: 'What’s new in 1.25.2',
    points: [
      'Watch together: less buffering for members, and a lost “resume” is now re-sent automatically.',
      'Old rooms no longer show a “Rejoin” banner once they have closed.',
    ],
  },
  '1.25.0': {
    title: 'What’s new in 1.25',
    points: ['An anonymous watch-time total (only seconds, never what you watch) helps keep LauraTV running well.'],
  },
  '1.24.0': {
    title: 'What’s new in 1.24',
    points: [
      'Watch-together rooms have quick emoji reactions and a “Ready?” check, so everyone can start at the same time.',
    ],
  },
  '1.23.0': {
    title: 'What’s new in 1.23',
    points: [
      'Trailers now play quietly behind the title on movie and show pages. Turn it off with “Autoplay trailers” in Settings (good for saving data).',
      'When an episode ends, the next one starts after a short countdown. Tap the cross to stay.',
    ],
  },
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
