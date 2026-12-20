import React from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { getPosterUrl } from '../../services/media-api/helpers';
import { useQuickActions } from '../quick-actions/QuickActionsProvider';
import { colors } from '../../theme/colors';
import type { WatchDiscoveryItem } from './category-service';
import { themedStyles } from '../../theme/themed';

type Props = {
  item: WatchDiscoveryItem;
};

export function WatchPosterCard({ item }: Props) {
  const router = useRouter();
  const quick = useQuickActions();
  const { width } = useWindowDimensions();
  const cardWidth = Math.min(116, Math.max(96, width * 0.275));
  const title = item.title || item.name || 'Untitled';
  const year = (item.release_date || item.first_air_date || '').slice(0, 4);
  const posterUrl = getPosterUrl(item.poster_path);

  return (
    <Pressable
      onPress={() => router.push(`/${item.media_type}/${item.id}` as never)}
      onLongPress={() =>
        quick.open({
          kind: 'media',
          id: item.id,
          mediaType: item.media_type,
          title,
          posterPath: item.poster_path,
          rating: item.vote_average,
          year: year || undefined,
        })
      }
      delayLongPress={320}
      accessibilityRole="button"
      accessibilityLabel={`Open ${title}`}
      style={({ pressed }) => [styles.card, { width: cardWidth }, pressed && styles.pressed]}
    >
      <View style={styles.posterWrap}>
        {posterUrl ? (
          <Image source={{ uri: posterUrl }} style={styles.poster} contentFit="cover" transition={180} />
        ) : null}
        {item.vote_average !== undefined && item.vote_average > 0 ? (
          <View style={styles.ratingBadge}>
            <Text style={styles.ratingText}>★ {item.vote_average.toFixed(1)}</Text>
          </View>
        ) : null}
      </View>
      <Text style={styles.title} numberOfLines={1}>{title}</Text>
      <Text style={styles.meta} numberOfLines={1}>
        {item.media_type === 'movie' ? 'Movie' : 'Series'}{year ? ` · ${year}` : ''}
      </Text>
    </Pressable>
  );
}

const styles = themedStyles(() => StyleSheet.create({
  card: {
    flexShrink: 0,
  },
  pressed: {
    opacity: 0.8,
    transform: [{ scale: 0.965 }],
  },
  posterWrap: {
    width: '100%',
    aspectRatio: 2 / 3,
    borderRadius: 11,
    overflow: 'hidden',
    backgroundColor: colors.bg.raised,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border.subtle,
  },
  poster: {
    width: '100%',
    height: '100%',
  },
  ratingBadge: {
    position: 'absolute',
    left: 6,
    bottom: 6,
    borderRadius: 999,
    paddingHorizontal: 6,
    paddingVertical: 2.5,
    backgroundColor: 'rgba(8, 10, 14, 0.78)',
  },
  ratingText: {
    color: colors.accent.light,
    fontSize: 9,
    fontWeight: '800',
  },
  title: {
    color: colors.text.primary,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 8,
    letterSpacing: -0.1,
  },
  meta: {
    color: colors.text.faint,
    fontSize: 9.5,
    marginTop: 2,
  },
}));
