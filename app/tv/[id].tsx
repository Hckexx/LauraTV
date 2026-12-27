import React, { useCallback, useState } from 'react';
import { haptic } from '../../src/utils/haptics';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  Linking,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { shareTitle } from '../../src/utils/share';
import { Header } from '../../src/components/common/Header';
import { WatchlistButton } from '../../src/components/media/WatchlistButton';
import { WatchRow } from '../../src/features/watch/WatchRow';
import { FadeOverlay } from '../../src/components/common/FadeOverlay';
import { Skeleton } from '../../src/components/common/Skeleton';
import { ErrorState } from '../../src/components/common/ErrorState';
import {
  fetchTVDetails,
  fetchTVCredits,
  fetchSimilarTVShows,
  fetchTVVideos,
  getBackdropUrl,
  getPosterUrl,
  getProfileUrl,
  getTrailerKey,
} from '../../src/services/media-api';
import { EpisodeBrowser } from '../../src/features/tv/EpisodeBrowser';
import { getContinueWatching } from '../../src/features/progress/storage';
import type { ContinueWatchingRecord } from '../../src/features/progress/types';
import { colors, withAlpha } from '../../src/theme/colors';
import { themedStyles } from '../../src/theme/themed';
import { TrailerPreview } from '../../src/components/media/TrailerPreview';

export default function TVDetailsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const tvId = Number(id);

  const [resume, setResume] = useState<ContinueWatchingRecord | undefined>();
  useFocusEffect(
    useCallback(() => {
      let active = true;
      void getContinueWatching().then((records) => {
        if (!active) return;
        setResume(
          records.find(
            (record) =>
              record.mediaType === 'tv' &&
              record.mediaId === tvId &&
              record.season !== undefined &&
              record.episode !== undefined,
          ),
        );
      });
      return () => {
        active = false;
      };
    }, [tvId]),
  );

  const {
    data: show,
    isLoading: showLoading,
    isError: showError,
    refetch: refetchShow,
  } = useQuery({
    queryKey: ['tvDetails', tvId],
    queryFn: () => fetchTVDetails(tvId),
    enabled: !!tvId,
  });

  const { data: credits } = useQuery({
    queryKey: ['tvCredits', tvId],
    queryFn: () => fetchTVCredits(tvId),
    enabled: !!tvId,
  });

  const { data: similar = [] } = useQuery({
    queryKey: ['similarTV', tvId],
    queryFn: () => fetchSimilarTVShows(tvId),
    enabled: !!tvId,
  });

  const { data: videos = [] } = useQuery({
    queryKey: ['tvVideos', tvId],
    queryFn: () => fetchTVVideos(tvId),
    enabled: !!tvId,
  });

  if (showLoading) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <Header showBack={true} />
        <ScrollView contentContainerStyle={styles.loadingContainer}>
          <Skeleton width="100%" height={260} borderRadius={0} />
          <View style={styles.loadingContent}>
            <Skeleton width="70%" height={24} borderRadius={6} />
            <Skeleton width="40%" height={16} borderRadius={4} style={{ marginTop: 8 }} />
            <Skeleton width="100%" height={80} borderRadius={8} style={{ marginTop: 16 }} />
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (showError || !show) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <Header showBack={true} />
        <ErrorState
          title="Series Not Found"
          message="Unable to retrieve details for this TV series."
          onRetry={refetchShow}
        />
      </SafeAreaView>
    );
  }

  const backdropUrl = getBackdropUrl(show.backdrop_path);
  const posterUrl = getPosterUrl(show.poster_path);
  const cast = credits?.cast?.slice(0, 12) || [];
  const trailerKey = getTrailerKey(videos);

  // CRITICAL: Support Season 0 (Specials). Filter only on episode_count > 0 and validate season_number is defined.
  const seasons =
    show.seasons?.filter(
      (s) =>
        s.episode_count > 0 &&
        s.season_number !== null &&
        s.season_number !== undefined &&
        Number.isInteger(s.season_number) &&
        s.season_number >= 0,
    ) || [];

  return (
    <View style={styles.safeArea}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        {/* Backdrop & Hero */}
        <View style={[styles.heroWrapper, { height: 300 + insets.top }]}>
          {backdropUrl ? (
            <Image
              source={{ uri: backdropUrl }}
              style={styles.backdropImage}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.noBackdrop} />
          )}
          {trailerKey ? <TrailerPreview videoKey={trailerKey} /> : null}
          <FadeOverlay style={styles.backdropFade} />

          {/* Floating Poster & Info Header */}
          <View style={styles.heroContent}>
            {posterUrl && (
              <Image
                source={{ uri: posterUrl }}
                style={styles.posterThumb}
                resizeMode="cover"
              />
            )}
            <View style={styles.heroMeta}>
              <Text style={styles.title} numberOfLines={2}>
                {show.name}
              </Text>
              {show.tagline ? (
                <Text style={styles.tagline} numberOfLines={2}>
                  "{show.tagline}"
                </Text>
              ) : null}

              {/* Badges Row */}
              <View style={styles.badgesRow}>
                {show.vote_average > 0 && (
                  <View style={styles.ratingPill}>
                    <Text style={styles.starText}>★</Text>
                    <Text style={styles.ratingText}>{show.vote_average.toFixed(1)}</Text>
                  </View>
                )}
                {show.first_air_date && (
                  <Text style={styles.metaYear}>{show.first_air_date.slice(0, 4)}</Text>
                )}
                <Text style={styles.metaSeasons}>
                  {show.number_of_seasons} {show.number_of_seasons === 1 ? 'Season' : 'Seasons'}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Genres */}
        {show.genres && show.genres.length > 0 && (
          <View style={styles.genreRow}>
            {show.genres.map((genre) => (
              <View key={genre.id} style={styles.genreTag}>
                <Text style={styles.genreTagText}>{genre.name}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Action Buttons */}
        <View style={styles.actionsContainer}>
          <TouchableOpacity
            style={styles.watchNowButton}
            onPress={() => {
              haptic.light();
              router.push(
                resume
                  ? `/watch/${show.id}?type=tv&season=${resume.season}&episode=${resume.episode}`
                  : `/watch/${show.id}?type=tv`,
              );
            }}
            activeOpacity={0.85}
          >
            <Ionicons name="play" size={18} color={colors.bg.base} />
            <Text style={styles.watchNowText}>
              {resume ? `Resume S${resume.season} E${resume.episode}` : 'Watch Series'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.watchTogetherButton}
            onPress={() => router.push(`/cowatch?type=tv&id=${show.id}`)}
            activeOpacity={0.85}
          >
            <Ionicons name="people" size={18} color={colors.accent.primary} />
            <Text style={styles.watchTogetherText}>Watch Together</Text>
          </TouchableOpacity>

          <View style={styles.secondaryActionsRow}>
            <View style={{ flex: 1 }}>
              <WatchlistButton
                id={show.id}
                mediaType="tv"
                title={show.name}
                posterPath={show.poster_path}
                rating={show.vote_average}
                year={show.first_air_date?.slice(0, 4)}
              />
            </View>

            <TouchableOpacity
              style={styles.trailerButton}
              onPress={() => { void shareTitle('tv', show.id, show.name); }}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="Share"
            >
              <Ionicons name="share-outline" size={16} color={colors.text.primary} />
              <Text style={styles.trailerText}>Share</Text>
            </TouchableOpacity>

            {trailerKey && (
              <TouchableOpacity
                style={styles.trailerButton}
                onPress={() => Linking.openURL(`https://www.youtube.com/watch?v=${trailerKey}`)}
                activeOpacity={0.7}
              >
                <Ionicons name="logo-youtube" size={16} color="#ef4444" />
                <Text style={styles.trailerText}>Trailer</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Synopsis / Overview */}
        {show.overview ? (
          <View style={styles.overviewSection}>
            <Text style={styles.sectionHeading}>Overview</Text>
            <Text style={styles.overviewText}>{show.overview}</Text>
          </View>
        ) : null}

        {seasons.length > 0 && (
          <EpisodeBrowser showId={show.id} seasons={seasons} resume={resume} />
        )}

        {/* Featured Cast */}
        {cast.length > 0 && (
          <View style={styles.castSection}>
            <Text style={styles.sectionHeading}>Cast</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.castList}
            >
              {cast.map((person) => {
                const profileUrl = getProfileUrl(person.profile_path);
                return (
                  <View key={person.id} style={styles.castCard}>
                    <View style={styles.castImageContainer}>
                      {profileUrl ? (
                        <Image
                          source={{ uri: profileUrl }}
                          style={styles.castImage}
                          resizeMode="cover"
                        />
                      ) : (
                        <View style={styles.castPlaceholder}>
                          <Ionicons name="person" size={24} color={colors.text.faint} />
                        </View>
                      )}
                    </View>
                    <Text style={styles.castName} numberOfLines={1}>
                      {person.name}
                    </Text>
                    <Text style={styles.castChar} numberOfLines={1}>
                      {person.character}
                    </Text>
                  </View>
                );
              })}
            </ScrollView>
          </View>
        )}

        {similar.length > 0 && (
          <WatchRow
            title="More like this"
            items={similar
              .filter((item) => item.poster_path)
              .slice(0, 14)
              .map((item) => ({ ...item, media_type: 'tv' as const }))}
          />
        )}
      </ScrollView>

      <TouchableOpacity
        onPress={() => router.back()}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel="Go back"
        style={[styles.floatingBack, { top: insets.top + 8 }]}
      >
        <Ionicons name="chevron-back" size={22} color={colors.text.primary} />
      </TouchableOpacity>
    </View>
  );
}

const styles = themedStyles(() => StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.bg.base,
  },
  container: {
    flex: 1,
  },
  contentContainer: {
    paddingBottom: 48,
    maxWidth: 960,
    width: '100%',
    alignSelf: 'center',
  },
  loadingContainer: {
    paddingBottom: 48,
    maxWidth: 960,
    width: '100%',
    alignSelf: 'center',
  },
  loadingContent: {
    padding: 16,
  },
  floatingBack: {
    position: 'absolute',
    left: 12,
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(13, 15, 18, 0.62)',
  },
  heroWrapper: {
    position: 'relative',
    height: 300,
    justifyContent: 'flex-end',
  },
  backdropImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    opacity: 0.9,
  },
  noBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.bg.raised,
  },
  backdropFade: {
    bottom: 0,
    height: 190,
  },
  heroContent: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 14,
  },
  posterThumb: {
    width: 90,
    height: 135,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.border.medium,
  },
  heroMeta: {
    flex: 1,
    gap: 4,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.text.primary,
    letterSpacing: -0.4,
  },
  tagline: {
    fontSize: 12,
    fontStyle: 'italic',
    color: colors.text.secondary,
  },
  badgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 4,
  },
  ratingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: withAlpha(colors.accent.primary, 0.12),
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.accent.border,
    gap: 3,
  },
  starText: {
    fontSize: 10,
    color: colors.accent.primary,
  },
  ratingText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.accent.primary,
  },
  metaYear: {
    fontSize: 12,
    color: colors.text.secondary,
    fontWeight: '600',
  },
  metaSeasons: {
    fontSize: 12,
    color: colors.text.faint,
  },
  genreRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    paddingHorizontal: 16,
    marginTop: 16,
  },
  genreTag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  genreTagText: {
    fontSize: 11,
    color: colors.text.secondary,
    fontWeight: '500',
  },
  actionsContainer: {
    paddingHorizontal: 16,
    marginTop: 20,
    gap: 10,
  },
  watchNowButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accent.primary,
    paddingVertical: 13,
    borderRadius: 8,
    gap: 8,
  },
  watchNowText: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.bg.base,
  },
  watchTogetherButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bg.surface,
    borderWidth: 1,
    borderColor: colors.border.medium,
    paddingVertical: 12,
    borderRadius: 8,
    gap: 8,
  },
  watchTogetherText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text.primary,
  },
  secondaryActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  trailerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  trailerText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.text.primary,
  },
  overviewSection: {
    paddingHorizontal: 16,
    marginTop: 28,
    gap: 6,
  },
  sectionHeading: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text.primary,
    letterSpacing: -0.2,
    marginBottom: 6,
  },
  overviewText: {
    fontSize: 13,
    color: colors.text.secondary,
    lineHeight: 20,
  },
  castSection: {
    marginTop: 28,
    paddingLeft: 16,
  },
  castList: {
    paddingRight: 16,
    gap: 12,
    marginTop: 8,
  },
  castCard: {
    width: 80,
    alignItems: 'center',
  },
  castImageContainer: {
    width: 72,
    height: 96,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: colors.bg.raised,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    marginBottom: 6,
  },
  castImage: {
    width: '100%',
    height: '100%',
  },
  castPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  castName: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.text.primary,
    textAlign: 'center',
  },
  castChar: {
    fontSize: 9,
    color: colors.text.faint,
    textAlign: 'center',
  },
}));
