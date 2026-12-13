import type { ComponentProps } from 'react';
import type { Ionicons } from '@expo/vector-icons';

type IonName = ComponentProps<typeof Ionicons>['name'];

// Keyed by TMDB genre name so movie and TV ids share the same artwork.
const ICONS: Record<string, IonName> = {
  Action: 'flame',
  'Action & Adventure': 'flame',
  Adventure: 'compass',
  Animation: 'color-palette',
  Comedy: 'happy',
  Crime: 'finger-print',
  Documentary: 'earth',
  Drama: 'ribbon',
  Family: 'people',
  Kids: 'balloon',
  Fantasy: 'planet',
  History: 'hourglass',
  Horror: 'skull',
  Music: 'musical-notes',
  Mystery: 'search',
  News: 'newspaper',
  Reality: 'videocam',
  Romance: 'heart',
  'Science Fiction': 'rocket',
  'Sci-Fi & Fantasy': 'rocket',
  Soap: 'water',
  Talk: 'mic',
  'TV Movie': 'tv',
  Thriller: 'pulse',
  War: 'shield',
  'War & Politics': 'shield',
  Western: 'sunny',
};

export const genreIcon = (name: string): IonName => ICONS[name] ?? 'film';
