import React from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import type { AnimeItem } from '../../services/jikan';
import { useQuickActions } from '../quick-actions/QuickActionsProvider';
import { colors } from '../../theme/colors';
import { themedStyles } from '../../theme/themed';

export function AnimePosterCard({ item }: { item: AnimeItem }) {
  const router = useRouter();
  const quick = useQuickActions();
  const { width } = useWindowDimensions();
  const cardWidth = Math.min(116, Math.max(96, width * 0.275));
  const meta = [item.type, item.episodes ? `${item.episodes} eps` : item.status === 'Currently Airing' ? 'Airing' : undefined]
    .filter(Boolean)
    .join(' · ');

  return (
    <Pressable
      onPress={() => router.push(`/anime/${item.malId}` as never)}
      onLongPress={() =>
        quick.open({ kind: 'anime', malId: item.malId, title: item.title, posterUrl: item.posterUrl, subtitle: meta || 'Anime' })
      }
      delayLongPress={320}
      accessibilityRole="button"
      accessibilityLabel={`Open ${item.title}`}
      style={({ pressed }) => [{ width: cardWidth }, pressed && styles.pressed]}
    >
      <View style={styles.posterWrap}>
        {item.posterUrl ? <Image source={{ uri: item.posterUrl }} style={styles.poster} contentFit="cover" transition={180} /> : null}
        {item.score ? (
          <View style={styles.rating}>
            <Text style={styles.ratingText}>★ {item.score.toFixed(1)}</Text>
          </View>
        ) : null}
      </View>
      <Text style={styles.title} numberOfLines={1}>{item.title}</Text>
      <Text style={styles.meta} numberOfLines={1}>{meta}</Text>
    </Pressable>
  );
}

const styles = themedStyles(() => StyleSheet.create({
  pressed: { opacity: 0.72, transform: [{ scale: 0.975 }] },
  posterWrap: {
    width: '100%',
    aspectRatio: 2 / 3,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: colors.bg.raised,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border.subtle,
  },
  poster: { width: '100%', height: '100%' },
  rating: { position: 'absolute', left: 5, bottom: 5, borderRadius: 3, paddingHorizontal: 4, paddingVertical: 2, backgroundColor: 'rgba(0,0,0,0.82)' },
  ratingText: { color: colors.accent.light, fontSize: 9, fontWeight: '800' },
  title: { color: colors.text.primary, fontSize: 11.5, fontWeight: '600', marginTop: 6 },
  meta: { color: colors.text.faint, fontSize: 9.5, marginTop: 2 },
}));
