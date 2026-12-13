import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Skeleton } from '../../components/common/Skeleton';
import { fetchTVSeason, getStillUrl } from '../../services/media-api';
import { colors } from '../../theme/colors';
import type { TVSeasonSummary } from '../../types/media';
import type { ContinueWatchingRecord } from '../progress/types';
import { themedStyles } from '../../theme/themed';

type Props = {
  showId: number;
  seasons: TVSeasonSummary[];
  resume?: ContinueWatchingRecord;
};

const seasonLabel = (season: TVSeasonSummary) =>
  season.season_number === 0 ? 'Specials' : `Season ${season.season_number}`;

export function EpisodeBrowser({ showId, seasons, resume }: Props) {
  const router = useRouter();

  const defaultSeason = useMemo(() => {
    if (resume?.season !== undefined && seasons.some((s) => s.season_number === resume.season)) {
      return resume.season;
    }
    return (seasons.find((s) => s.season_number >= 1) ?? seasons[0])?.season_number ?? 1;
  }, [resume?.season, seasons]);

  const [selected, setSelected] = useState<number>(defaultSeason);

  // Jump to the in-progress season once the history record arrives.
  useEffect(() => {
    setSelected(defaultSeason);
  }, [defaultSeason]);

  const { data: season, isLoading, isError, refetch } = useQuery({
    queryKey: ['tvSeason', showId, selected],
    queryFn: () => fetchTVSeason(showId, selected),
    enabled: Number.isInteger(selected) && selected >= 0,
  });

  const episodes = season?.episodes ?? [];

  return (
    <View style={styles.wrap}>
      <Text style={styles.heading}>Episodes</Text>

      {seasons.length > 1 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}
        >
          {seasons.map((item) => {
            const active = item.season_number === selected;
            return (
              <Pressable
                key={item.id}
                onPress={() => setSelected(item.season_number)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{seasonLabel(item)}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}

      {isLoading ? (
        <View style={styles.list}>
          {[0, 1, 2].map((i) => (
            <View key={i} style={styles.row}>
              <Skeleton width={128} height={72} borderRadius={5} />
              <View style={styles.rowText}>
                <Skeleton width="70%" height={13} borderRadius={4} />
                <Skeleton width="40%" height={10} borderRadius={4} />
              </View>
            </View>
          ))}
        </View>
      ) : isError ? (
        <Pressable onPress={() => void refetch()} style={styles.message}>
          <Text style={styles.messageText}>Couldn’t load episodes. Tap to retry.</Text>
        </Pressable>
      ) : episodes.length === 0 ? (
        <View style={styles.message}>
          <Text style={styles.messageText}>No episodes listed for this season yet.</Text>
        </View>
      ) : (
        <View style={styles.list}>
          {episodes.map((episode, index) => {
            const stillUrl = getStillUrl(episode.still_path);
            const isResume =
              resume?.season === selected && resume.episode === episode.episode_number;
            const progress =
              isResume &&
              resume.positionSeconds !== undefined &&
              resume.durationSeconds !== undefined &&
              resume.durationSeconds > 0
                ? Math.min(1, resume.positionSeconds / resume.durationSeconds)
                : 0;

            return (
              <View key={episode.id}>
                {index > 0 ? <View style={styles.divider} /> : null}
                <Pressable
                  onPress={() =>
                    router.push(
                      `/watch/${showId}?type=tv&season=${selected}&episode=${episode.episode_number}` as never,
                    )
                  }
                  accessibilityRole="button"
                  accessibilityLabel={`Play episode ${episode.episode_number}, ${episode.name}`}
                  style={({ pressed }) => [styles.row, pressed && styles.pressed]}
                >
                  <View style={styles.still}>
                    {stillUrl ? (
                      <Image source={{ uri: stillUrl }} style={styles.stillImage} contentFit="cover" transition={150} />
                    ) : (
                      <View style={styles.noStill}>
                        <Ionicons name="play" size={18} color={colors.text.faint} />
                      </View>
                    )}
                    {progress > 0 ? (
                      <View style={styles.progressTrack}>
                        <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
                      </View>
                    ) : null}
                  </View>

                  <View style={styles.rowText}>
                    <Text style={styles.epTitle} numberOfLines={1}>
                      {episode.episode_number}. {episode.name}
                    </Text>
                    <Text style={styles.epMeta} numberOfLines={1}>
                      {isResume ? <Text style={styles.resumeTag}>Resume  ·  </Text> : null}
                      {episode.runtime > 0 ? `${episode.runtime} min` : 'Episode'}
                      {episode.vote_average > 0 ? `  ·  ★ ${episode.vote_average.toFixed(1)}` : ''}
                    </Text>
                    {episode.overview ? (
                      <Text style={styles.epOverview} numberOfLines={2}>{episode.overview}</Text>
                    ) : null}
                  </View>

                  <Pressable
                    onPress={(event) => {
                      event.stopPropagation();
                      router.push(
                        `/cowatch?type=tv&id=${showId}&season=${selected}&episode=${episode.episode_number}` as never,
                      );
                    }}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel={`Watch episode ${episode.episode_number} together`}
                    style={styles.togetherButton}
                  >
                    <Ionicons name="people-outline" size={18} color={colors.text.secondary} />
                  </Pressable>
                </Pressable>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = themedStyles(() => StyleSheet.create({
  wrap: {
    marginTop: 32,
    paddingHorizontal: 16,
  },
  heading: {
    color: colors.text.primary,
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  chips: {
    gap: 8,
    paddingTop: 14,
    paddingBottom: 4,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 16,
    backgroundColor: colors.bg.raised,
  },
  chipActive: {
    backgroundColor: colors.accent.primary,
  },
  chipText: {
    color: colors.text.secondary,
    fontSize: 13,
    fontWeight: '600',
  },
  chipTextActive: {
    color: colors.bg.base,
    fontWeight: '700',
  },
  list: {
    marginTop: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 14,
  },
  pressed: {
    opacity: 0.65,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border.subtle,
  },
  still: {
    width: 128,
    aspectRatio: 16 / 9,
    borderRadius: 5,
    overflow: 'hidden',
    backgroundColor: colors.bg.raised,
  },
  stillImage: {
    width: '100%',
    height: '100%',
  },
  noStill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressTrack: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 3,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.accent.primary,
  },
  rowText: {
    flex: 1,
    gap: 3,
  },
  epTitle: {
    color: colors.text.primary,
    fontSize: 14,
    fontWeight: '600',
  },
  epMeta: {
    color: colors.text.faint,
    fontSize: 12,
  },
  resumeTag: {
    color: colors.accent.primary,
    fontWeight: '700',
  },
  epOverview: {
    color: colors.text.secondary,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 2,
  },
  togetherButton: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  message: {
    paddingVertical: 24,
  },
  messageText: {
    color: colors.text.secondary,
    fontSize: 13,
  },
}));
