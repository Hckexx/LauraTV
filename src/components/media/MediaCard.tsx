import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { useRouter } from 'expo-router';
import { getPosterUrl } from '../../services/media-api/helpers';
import { useQuickActions } from '../../features/quick-actions/QuickActionsProvider';
import { colors } from '../../theme/colors';
import type { MediaType } from '../../types/media';
import { themedStyles } from '../../theme/themed';

interface MediaCardProps {
  id: number;
  title: string;
  posterPath: string | null | undefined;
  mediaType: MediaType;
  rating?: number;
  year?: string;
}

export const MediaCard: React.FC<MediaCardProps> = ({
  id,
  title,
  posterPath,
  mediaType,
  rating,
  year,
}) => {
  const router = useRouter();
  const quick = useQuickActions();
  const posterUrl = getPosterUrl(posterPath);

  const handlePress = () => {
    if (mediaType === 'movie') {
      router.push(`/movie/${id}`);
    } else {
      router.push(`/tv/${id}`);
    }
  };

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={handlePress}
      onLongPress={() =>
        quick.open({ kind: 'media', id, mediaType, title, posterPath, rating, year })
      }
      delayLongPress={320}
      activeOpacity={0.8}
    >
      <View style={styles.posterContainer}>
        {posterUrl ? (
          <Image
            source={{ uri: posterUrl }}
            style={styles.posterImage}
            resizeMode="cover"
          />
        ) : (
          <View style={styles.noPoster}>
            <Text style={styles.noPosterLogo}>
              LAURA<Text style={styles.noPosterRed}>TV</Text>
            </Text>
            <Text style={styles.noPosterSub}>No Poster</Text>
          </View>
        )}

        {/* Rating Badge */}
        {rating !== undefined && rating > 0 && (
          <View style={styles.ratingBadge}>
            <Text style={styles.starText}>★</Text>
            <Text style={styles.ratingText}>{rating.toFixed(1)}</Text>
          </View>
        )}

      </View>
      <View style={styles.bottomOverlay}>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        <View style={styles.metaRow}>
          <Text style={styles.year}>{year || (mediaType === 'movie' ? 'Movie' : 'Series')}</Text>
          <Text style={styles.watchHint}>View</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = themedStyles(() => StyleSheet.create({
  card: {
    width: '100%',
    backgroundColor: 'transparent',
  },
  posterContainer: {
    aspectRatio: 2 / 3,
    width: '100%',
    position: 'relative',
    backgroundColor: colors.bg.raised,
    borderRadius: 6,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border.subtle,
  },
  posterImage: {
    width: '100%',
    height: '100%',
  },
  noPoster: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bg.raised,
    padding: 12,
  },
  noPosterLogo: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.text.secondary,
    letterSpacing: 1,
  },
  noPosterRed: {
    color: colors.brand.red,
  },
  noPosterSub: {
    fontSize: 10,
    color: colors.text.faint,
    marginTop: 4,
  },
  ratingBadge: {
    position: 'absolute',
    top: 7,
    left: 7,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.82)',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 3,
    gap: 3,
  },
  starText: {
    fontSize: 10,
    color: colors.accent.primary,
  },
  ratingText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  typeBadge: {
    position: 'absolute',
    bottom: 7,
    left: 7,
    backgroundColor: 'rgba(0, 0, 0, 0.78)',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 3,
  },
  typeText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#FFFFFF',
    textTransform: 'uppercase',
  },
  bottomOverlay: {
    paddingTop: 8,
    paddingHorizontal: 1,
    paddingBottom: 2,
  },
  title: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.text.primary,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 3,
  },
  year: {
    fontSize: 10,
    color: colors.text.faint,
  },
  watchHint: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.accent.primary,
  },
}));
