import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { getPosterUrl } from '../../services/media-api/helpers';
import { colors } from '../../theme/colors';
import type { MediaItem, MediaType } from '../../types/media';
import { WatchlistIconButton } from './WatchlistIconButton';
import { themedStyles } from '../../theme/themed';

export type ResultRowItem = {
  key: string;
  id: number;
  mediaType: MediaType;
  title: string;
  posterPath: string | null;
  year?: string;
  rating?: number;
  overview?: string;
  /** Set for anime results, which open the anime page instead of /movie or /tv. */
  anime?: boolean;
};

export const toAnimeRow = (item: { malId: number; title: string; posterUrl?: string | null; year?: number | null; score?: number | null; synopsis?: string | null }): ResultRowItem => ({
  key: `anime-${item.malId}`,
  id: item.malId,
  mediaType: 'tv',
  title: item.title,
  posterPath: item.posterUrl ?? null,
  year: item.year ? String(item.year) : undefined,
  rating: item.score ?? undefined,
  overview: item.synopsis ?? undefined,
  anime: true,
});

export const toResultRow = (item: MediaItem, mediaType: MediaType): ResultRowItem => ({
  key: `${mediaType}-${item.id}`,
  id: item.id,
  mediaType,
  title: (mediaType === 'movie' ? item.title : item.name) || item.title || item.name || 'Untitled',
  posterPath: item.poster_path,
  year: (item.release_date || item.first_air_date || '').slice(0, 4) || undefined,
  rating: item.vote_average,
  overview: item.overview,
});

type Props = {
  item: ResultRowItem;
  /** Optional rank shown in a left gutter (used for Top lists). */
  rank?: number;
};

export function SearchResultRow({ item, rank }: Props) {
  const router = useRouter();
  const posterUrl = getPosterUrl(item.posterPath);
  const kind = item.anime ? 'Anime' : item.mediaType === 'movie' ? 'Movie' : 'Series';
  const meta = [kind, item.year].filter(Boolean).join('  ·  ');

  return (
    <Pressable
      onPress={() => router.push((item.anime ? `/anime/${item.id}` : `/${item.mediaType}/${item.id}`) as never)}
      accessibilityRole="button"
      accessibilityLabel={`Open ${item.title}`}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      {rank !== undefined ? <Text style={styles.rank}>{rank}</Text> : null}

      <View style={styles.poster}>
        {posterUrl ? (
          <Image source={{ uri: posterUrl }} style={styles.posterImage} contentFit="cover" transition={150} />
        ) : (
          <View style={styles.posterFallback}>
            <Ionicons name="film-outline" size={18} color={colors.text.faint} />
          </View>
        )}
      </View>

      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={1}>{item.title}</Text>
        <View style={styles.metaRow}>
          <Text style={styles.meta} numberOfLines={1}>{meta}</Text>
          {item.rating !== undefined && item.rating > 0 ? (
            <Text style={styles.rating}>★ {item.rating.toFixed(1)}</Text>
          ) : null}
        </View>
        {item.overview ? (
          <Text style={styles.overview} numberOfLines={2}>{item.overview}</Text>
        ) : null}
      </View>

      <WatchlistIconButton
        id={item.id}
        mediaType={item.mediaType}
        title={item.title}
        posterPath={item.posterPath}
        rating={item.rating}
        year={item.year}
      />
    </Pressable>
  );
}

const POSTER_W = 62;

const styles = themedStyles(() => StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 14,
  },
  pressed: {
    opacity: 0.65,
  },
  rank: {
    width: 22,
    textAlign: 'center',
    color: colors.text.faint,
    fontSize: 16,
    fontWeight: '700',
  },
  poster: {
    width: POSTER_W,
    aspectRatio: 2 / 3,
    borderRadius: 5,
    overflow: 'hidden',
    backgroundColor: colors.bg.raised,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border.subtle,
  },
  posterImage: {
    width: '100%',
    height: '100%',
  },
  posterFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
    gap: 3,
  },
  title: {
    color: colors.text.primary,
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: -0.1,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  meta: {
    color: colors.text.faint,
    fontSize: 12,
  },
  rating: {
    color: colors.accent.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  overview: {
    color: colors.text.secondary,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 2,
  },
}));
