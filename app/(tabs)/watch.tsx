import React, { useCallback, useEffect, useState } from 'react';
import { onSyncApplied } from '../../src/features/sync/sync-service';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { useQueries, useQuery } from '@tanstack/react-query';
import { fetchTVDetails } from '../../src/services/media-api';
import { loadNewEpisodes, type NewEpCandidate } from '../../src/features/watch/new-episodes';
import { Header } from '../../src/components/common/Header';
import { ContinueWatchingRow } from '../../src/features/progress/ContinueWatchingRow';
import {
  getContinueWatching,
  removeContinueWatching,
  upsertContinueWatching,
} from '../../src/features/progress/storage';
import type { ContinueWatchingRecord } from '../../src/features/progress/types';
import { WATCH_CATEGORIES } from '../../src/features/watch/categories';
import { fetchWatchCategory, type WatchDiscoveryItem } from '../../src/features/watch/category-service';
import { FeaturedHero } from '../../src/features/watch/FeaturedHero';
import { WatchRow } from '../../src/features/watch/WatchRow';
import { getWatchlist, toggleWatchlist } from '../../src/services/storage/watchlist';
import { BrowseStrip } from '../../src/features/browse/BrowseStrip';
import { haptic } from '../../src/utils/haptics';
import { colors } from '../../src/theme/colors';
import type { WatchlistItem } from '../../src/types/watchlist';
import { themedStyles } from '../../src/theme/themed';

const toDiscoveryItem = (item: WatchlistItem): WatchDiscoveryItem => ({
  id: item.id,
  title: item.mediaType === 'movie' ? item.title : undefined,
  name: item.mediaType === 'tv' ? item.title : undefined,
  poster_path: item.posterPath,
  media_type: item.mediaType,
  vote_average: item.rating,
  ...(item.mediaType === 'movie' ? { release_date: item.year } : { first_air_date: item.year }),
});

export default function WatchHubScreen() {
  const router = useRouter();
  const [history, setHistory] = useState<ContinueWatchingRecord[]>([]);
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const categoryQueries = useQueries({
    queries: WATCH_CATEGORIES.map((category) => ({
      queryKey: ['watch-category', category.id],
      queryFn: () => fetchWatchCategory(category),
      staleTime: 1000 * 60 * 10,
      retry: 1,
    })),
  });

  const loadLocalRows = useCallback(async () => {
    const [nextHistory, nextWatchlist] = await Promise.all([
      getContinueWatching(),
      getWatchlist(),
    ]);
    setHistory(nextHistory);
    setWatchlist(nextWatchlist);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadLocalRows();
    }, [loadLocalRows]),
  );

  // A sync that brought in changes from another device refreshes the rows.
  useEffect(() => onSyncApplied(() => void loadLocalRows()), [loadLocalRows]);

  // Shows you follow (My List / Continue Watching) that aired a new episode in the last two weeks.
  const followed = React.useMemo<NewEpCandidate[]>(
    () => [
      ...history
        .filter((r) => r.mediaType === 'tv')
        .map((r) => ({ id: r.mediaId, title: r.title, posterPath: r.posterPath, seenSeason: r.season, seenEpisode: r.episode })),
      ...watchlist.filter((w) => w.mediaType === 'tv').map((w) => ({ id: w.id, title: w.title, posterPath: w.posterPath ?? null })),
    ],
    [history, watchlist],
  );
  const followedKey = followed.map((f) => `${f.id}:${f.seenSeason ?? ''}:${f.seenEpisode ?? ''}`).join(',');
  const newEpisodes = useQuery({
    queryKey: ['new-episodes', followedKey],
    enabled: followed.length > 0,
    staleTime: 1000 * 60 * 30,
    queryFn: () => loadNewEpisodes(followed, fetchTVDetails),
  });
  const newEpisodeItems = React.useMemo<WatchDiscoveryItem[]>(
    () =>
      (newEpisodes.data ?? []).map((ep) => {
        const f = followed.find((x) => x.id === ep.id);
        return { id: ep.id, name: f?.title ?? 'New episode', poster_path: f?.posterPath ?? null, media_type: 'tv' as const, first_air_date: ep.airDate };
      }),
    [newEpisodes.data, followed],
  );

  const trendingData = categoryQueries[0]?.data;
  const featured = React.useMemo(
    () => (trendingData ?? []).filter((item) => item.backdrop_path && item.overview).slice(0, 5),
    [trendingData],
  );

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([
      loadLocalRows(),
      ...categoryQueries.map((query) => query.refetch()),
    ]);
    setRefreshing(false);
  }, [categoryQueries, loadLocalRows]);

  const savedKeys = React.useMemo(
    () => new Set(watchlist.map((item) => `${item.mediaType}:${item.id}`)),
    [watchlist],
  );

  const handleToggleList = useCallback(async (item: WatchDiscoveryItem) => {
    const result = await toggleWatchlist({
      id: item.id,
      mediaType: item.media_type,
      title: item.title || item.name || 'Untitled',
      posterPath: item.poster_path,
      rating: item.vote_average,
      year: (item.release_date || item.first_air_date || '').slice(0, 4) || undefined,
      addedAt: new Date().toISOString(),
    });
    haptic.success();
    setWatchlist(result.list);
  }, []);

  const handleRemoveHistory = useCallback(async (record: ContinueWatchingRecord) => {
    const updated = await removeContinueWatching(record.mediaId, record.mediaType);
    setHistory(updated);
  }, []);

  /** Anime moves on to the next episode; movies and shows simply leave the row. */
  const handleMarkWatched = useCallback(async (record: ContinueWatchingRecord) => {
    haptic.success();
    if (record.mediaType === 'mal' && record.episode !== undefined) {
      const { positionSeconds: _p, durationSeconds: _d, episodeName: _n, ...rest } = record;
      setHistory(await upsertContinueWatching({ ...rest, episode: record.episode + 1, updatedAt: Date.now() }));
      return;
    }
    setHistory(await removeContinueWatching(record.mediaId, record.mediaType));
  }, []);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <Header />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.accent.primary}
          />
        }
      >
        <FeaturedHero
          items={featured}
          isLoading={categoryQueries[0]?.isLoading}
          savedKeys={savedKeys}
          onToggleList={handleToggleList}
        />

        <ContinueWatchingRow records={history} onRemove={handleRemoveHistory} onMarkWatched={handleMarkWatched} />

        {newEpisodeItems.length > 0 ? <WatchRow title="New episodes" items={newEpisodeItems} /> : null}

        <BrowseStrip />

        <WatchRow
          title="My List"
          items={watchlist.map(toDiscoveryItem)}
          actionLabel={watchlist.length > 0 ? 'See All' : undefined}
          onAction={() => router.push('/watchlist')}
        />

        {WATCH_CATEGORIES.map((category, index) => {
          const query = categoryQueries[index];
          return (
            <WatchRow
              key={category.id}
              title={category.title}
              items={query.data || []}
              isLoading={query.isLoading}
              isError={query.isError}
              onRetry={() => void query.refetch()}
            />
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = themedStyles(() => StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.bg.base,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingBottom: 112,
  },
}));
