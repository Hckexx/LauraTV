import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { Header } from '../../src/components/common/Header';
import { SearchRowSkeleton } from '../../src/components/common/Skeleton';
import { GenrePillList } from '../../src/components/media/GenrePillList';
import {
  SearchResultRow,
  toAnimeRow,
  toResultRow,
  type ResultRowItem,
} from '../../src/components/media/SearchResultRow';
import {
  searchMovies,
  searchTVShows,
  fetchTrendingMovies,
  fetchTopRatedMovies,
  fetchTrendingTVShows,
  fetchTopRatedTVShows,
  fetchMovieGenres,
} from '../../src/services/media-api';
import { searchAnime } from '../../src/services/jikan';
import { FUZZY_MIN_SIMILARITY, similarity, spellingVariants } from '../../src/features/search/fuzzy';
import {
  addRecentSearch,
  clearRecentSearches,
  getRecentSearches,
  removeRecentSearch,
} from '../../src/features/search/recent-searches';
import { colors } from '../../src/theme/colors';
import type { MediaItem } from '../../src/types/media';
import { themedStyles } from '../../src/theme/themed';

type Scope = 'all' | 'movie' | 'tv' | 'anime';
type Explore = 'trending' | 'top-rated';
type YearBand = 'any' | '2020s' | '2010s' | 'older';

const YEAR_BANDS: { id: YearBand; label: string }[] = [
  { id: 'any', label: 'Any year' },
  { id: '2020s', label: '2020s' },
  { id: '2010s', label: '2010s' },
  { id: 'older', label: 'Older' },
];

const inBand = (year: string | undefined, band: YearBand) => {
  if (band === 'any') return true;
  const y = Number(year);
  if (!Number.isFinite(y) || y <= 0) return false;
  if (band === '2020s') return y >= 2020;
  if (band === '2010s') return y >= 2010 && y < 2020;
  return y < 2010;
};

const SCOPES: { id: Scope; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'movie', label: 'Movies' },
  { id: 'tv', label: 'Series' },
  { id: 'anime', label: 'Anime' },
];

const EXPLORE_TABS: { id: Explore; label: string }[] = [
  { id: 'trending', label: 'Trending' },
  { id: 'top-rated', label: 'Top rated' },
];

const interleave = <T,>(a: T[], b: T[]): T[] => {
  const out: T[] = [];
  for (let i = 0; i < Math.max(a.length, b.length); i += 1) {
    if (a[i]) out.push(a[i]);
    if (b[i]) out.push(b[i]);
  }
  return out;
};

const withPosters = (items: MediaItem[]) => items.filter((item) => item.poster_path);

export default function SearchScreen() {
  const [inputText, setInputText] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [scope, setScope] = useState<Scope>('all');
  const [exploreTab, setExploreTab] = useState<Explore>('trending');
  const [recents, setRecents] = useState<string[]>([]);
  const [yearBand, setYearBand] = useState<YearBand>('any');
  const [highOnly, setHighOnly] = useState(false);
  const router = useRouter();

  useEffect(() => {
    void getRecentSearches().then(setRecents);
  }, []);

  const commitSearch = useCallback(() => {
    void addRecentSearch(inputText).then(setRecents);
  }, [inputText]);

  useEffect(() => {
    const handler = setTimeout(() => setDebouncedQuery(inputText.trim()), 350);
    return () => clearTimeout(handler);
  }, [inputText]);

  const hasQuery = debouncedQuery.length > 0;

  const { data: movieResults = [], isLoading: moviesLoading } = useQuery({
    queryKey: ['searchMovies', debouncedQuery],
    queryFn: () => searchMovies(debouncedQuery),
    enabled: hasQuery,
  });
  const { data: tvResults = [], isLoading: tvLoading } = useQuery({
    queryKey: ['searchTV', debouncedQuery],
    queryFn: () => searchTVShows(debouncedQuery),
    enabled: hasQuery,
  });

  // Few or no results: try likely spellings ("akasamlo" -> "aakasamlo") and keep only close matches.
  const needsFuzzy =
    hasQuery && debouncedQuery.length >= 4 && !moviesLoading && !tvLoading && movieResults.length + tvResults.length < 3;
  const { data: fuzzy } = useQuery({
    queryKey: ['searchFuzzy', debouncedQuery],
    enabled: needsFuzzy,
    staleTime: 1000 * 60 * 5,
    retry: 0,
    queryFn: async (): Promise<{ movies: MediaItem[]; tv: MediaItem[] }> => {
      const variants = spellingVariants(debouncedQuery);
      const movies = new Map<number, MediaItem>();
      const shows = new Map<number, MediaItem>();
      const close = (it: MediaItem) => similarity(debouncedQuery, it.title || it.name || '') >= FUZZY_MIN_SIMILARITY;
      for (let i = 0; i < variants.length; i += 4) {
        const batch = variants.slice(i, i + 4);
        const lists = await Promise.all(
          batch.map(async (v) => {
            const [m, t] = await Promise.all([searchMovies(v).catch(() => []), searchTVShows(v).catch(() => [])]);
            return { m, t };
          }),
        );
        for (const { m, t } of lists) {
          m.filter(close).forEach((x) => movies.set(x.id, x));
          t.filter(close).forEach((x) => shows.set(x.id, x));
        }
        if (movies.size + shows.size >= 3) break;
      }
      return { movies: [...movies.values()], tv: [...shows.values()] };
    },
  });
  const similarMatches = !!fuzzy && fuzzy.movies.length + fuzzy.tv.length > 0 && movieResults.length + tvResults.length < 3;

  // Anime is only fetched when it is needed: on the Anime filter, or on All once a query is typed.
  const wantsAnime = hasQuery && (scope === 'anime' || scope === 'all');
  const { data: animeResults = [], isLoading: animeLoading } = useQuery({
    queryKey: ['searchAnime', debouncedQuery],
    queryFn: () => searchAnime(debouncedQuery),
    enabled: wantsAnime && debouncedQuery.length >= 2,
    retry: 1,
  });

  const exploring = !hasQuery;
  const { data: trendingMovies = [], isLoading: tmLoading } = useQuery({
    queryKey: ['trendingMovies'],
    queryFn: fetchTrendingMovies,
    enabled: exploring && exploreTab === 'trending',
  });
  const { data: trendingTV = [], isLoading: ttLoading } = useQuery({
    queryKey: ['trendingTV'],
    queryFn: fetchTrendingTVShows,
    enabled: exploring && exploreTab === 'trending',
  });
  const { data: topMovies = [], isLoading: trmLoading } = useQuery({
    queryKey: ['topRatedMovies'],
    queryFn: fetchTopRatedMovies,
    enabled: exploring && exploreTab === 'top-rated',
  });
  const { data: topTV = [], isLoading: trtLoading } = useQuery({
    queryKey: ['topRatedTV'],
    queryFn: fetchTopRatedTVShows,
    enabled: exploring && exploreTab === 'top-rated',
  });
  const { data: genres = [] } = useQuery({
    queryKey: ['movieGenres'],
    queryFn: fetchMovieGenres,
    enabled: exploring,
  });

  const searchRows = useMemo<ResultRowItem[]>(() => {
    const withSimilar = (list: MediaItem[], extra: MediaItem[] | undefined) => {
      if (!extra?.length) return list;
      const seen = new Set(list.map((x) => x.id));
      return [...list, ...extra.filter((x) => !seen.has(x.id))];
    };
    const movies = withPosters(withSimilar(movieResults, similarMatches ? fuzzy?.movies : undefined)).map((item) => toResultRow(item, 'movie'));
    const shows = withPosters(withSimilar(tvResults, similarMatches ? fuzzy?.tv : undefined)).map((item) => toResultRow(item, 'tv'));
    const anime = animeResults.filter((item) => item.posterUrl).map(toAnimeRow);
    const keep = (list: ResultRowItem[]) =>
      list.filter((row) => inBand(row.year, yearBand) && (!highOnly || (row.rating ?? 0) >= 7));
    if (scope === 'movie') return keep(movies);
    if (scope === 'tv') return keep(shows);
    if (scope === 'anime') return keep(anime);
    return keep([...interleave(movies, shows), ...anime.slice(0, 5)]);
  }, [movieResults, tvResults, animeResults, scope, yearBand, highOnly, fuzzy, similarMatches]);

  const exploreRows = useMemo<ResultRowItem[]>(() => {
    const movies = exploreTab === 'trending' ? trendingMovies : topMovies;
    const shows = exploreTab === 'trending' ? trendingTV : topTV;
    return interleave(
      withPosters(movies).map((item) => toResultRow(item, 'movie')),
      withPosters(shows).map((item) => toResultRow(item, 'tv')),
    ).slice(0, 20);
  }, [exploreTab, trendingMovies, trendingTV, topMovies, topTV]);

  const isLoading = hasQuery
    ? scope === 'anime'
      ? animeLoading
      : scope === 'all'
      ? moviesLoading || tvLoading
      : scope === 'movie' ? moviesLoading : tvLoading
    : exploreTab === 'trending'
    ? tmLoading || ttLoading
    : trmLoading || trtLoading;

  const rows = hasQuery ? searchRows : exploreRows;

  const surprise = useCallback(() => {
    const pool = exploreRows.filter((row) => (row.rating ?? 0) >= 6.5);
    const list = pool.length ? pool : exploreRows;
    if (!list.length) return;
    const pick = list[Math.floor(Math.random() * list.length)];
    router.push((pick.anime ? `/anime/${pick.id}` : `/${pick.mediaType}/${pick.id}`) as never);
  }, [exploreRows, router]);

  const header = (
    <View>
      {hasQuery ? (
        <View>
        <View style={styles.scopeRow}>
          {SCOPES.map((item) => {
            const active = scope === item.id;
            return (
              <Pressable
                key={item.id}
                onPress={() => setScope(item.id)}
                style={[styles.scopeChip, active && styles.scopeChipActive]}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
              >
                <Text style={[styles.scopeText, active && styles.scopeTextActive]}>{item.label}</Text>
              </Pressable>
            );
          })}
        </View>
        <View style={styles.filterRow}>
          {YEAR_BANDS.map((band) => {
            const active = yearBand === band.id;
            return (
              <Pressable
                key={band.id}
                onPress={() => setYearBand(band.id)}
                style={[styles.filterChip, active && styles.filterChipActive]}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
              >
                <Text style={[styles.filterText, active && styles.filterTextActive]}>{band.label}</Text>
              </Pressable>
            );
          })}
          <Pressable
            onPress={() => setHighOnly((v) => !v)}
            style={[styles.filterChip, highOnly && styles.filterChipActive]}
            accessibilityRole="button"
            accessibilityState={{ selected: highOnly }}
          >
            <Text style={[styles.filterText, highOnly && styles.filterTextActive]}>★ 7+</Text>
          </Pressable>
        </View>
        </View>
      ) : (
        <>
          <Pressable onPress={surprise} style={styles.surprise} accessibilityRole="button" accessibilityLabel="Surprise me">
            <Ionicons name="shuffle" size={17} color={colors.bg.base} />
            <Text style={styles.surpriseText}>Surprise me</Text>
          </Pressable>
          {recents.length > 0 ? (
            <View style={styles.recents}>
              <View style={styles.recentsHeader}>
                <Text style={styles.recentsTitle}>Recent searches</Text>
                <Pressable onPress={() => void clearRecentSearches().then(setRecents)} hitSlop={10} accessibilityRole="button">
                  <Text style={styles.recentsClear}>Clear</Text>
                </Pressable>
              </View>
              {recents.map((term) => (
                <Pressable key={term} onPress={() => setInputText(term)} style={styles.recentRow} accessibilityRole="button">
                  <Ionicons name="time-outline" size={16} color={colors.text.faint} />
                  <Text style={styles.recentText} numberOfLines={1}>{term}</Text>
                  <Pressable onPress={() => void removeRecentSearch(term).then(setRecents)} hitSlop={10} accessibilityLabel={`Remove ${term}`}>
                    <Ionicons name="close" size={16} color={colors.text.faint} />
                  </Pressable>
                </Pressable>
              ))}
            </View>
          ) : null}
          {genres.length > 0 ? (
            <View style={styles.genres}>
              <GenrePillList
                genres={genres.slice(0, 12)}
                selectedGenreId={null}
                onSelectGenre={(id) => {
                  const genre = genres.find((g) => g.id === id);
                  if (genre) setInputText(genre.name);
                }}
              />
            </View>
          ) : null}
          <View style={styles.exploreTabs}>
            {EXPLORE_TABS.map((tab) => {
              const active = exploreTab === tab.id;
              return (
                <Pressable
                  key={tab.id}
                  onPress={() => setExploreTab(tab.id)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  style={styles.exploreTab}
                >
                  <Text style={[styles.exploreTabText, active && styles.exploreTabTextActive]}>
                    {tab.label}
                  </Text>
                  <View style={[styles.exploreTabLine, active && styles.exploreTabLineActive]} />
                </Pressable>
              );
            })}
          </View>
        </>
      )}
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <Header />

      <View style={styles.searchBarWrap}>
        <View style={styles.inputWrapper}>
          <Ionicons name="search" size={18} color={colors.text.faint} />
          <TextInput
            style={styles.input}
            placeholder="Search movies, series and anime"
            placeholderTextColor={colors.text.faint}
            value={inputText}
            onChangeText={setInputText}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            onSubmitEditing={commitSearch}
            onBlur={commitSearch}
            selectionColor={colors.accent.primary}
          />
          {inputText.length > 0 ? (
            <Pressable
              onPress={() => setInputText('')}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel="Clear search"
            >
              <Ionicons name="close-circle" size={18} color={colors.text.faint} />
            </Pressable>
          ) : null}
        </View>
      </View>

      <FlatList
        data={isLoading ? [] : rows}
        keyExtractor={(item) => item.key}
        renderItem={({ item, index }) => (
          <SearchResultRow item={item} rank={hasQuery ? undefined : index + 1} />
        )}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListHeaderComponent={header}
        ListEmptyComponent={
          isLoading ? (
            <SearchRowSkeleton count={7} />
          ) : (
            <View style={styles.empty}>
              <Ionicons name="search-outline" size={30} color={colors.text.faint} />
              <Text style={styles.emptyTitle}>
                {hasQuery ? `Nothing for “${debouncedQuery}”` : 'Nothing to show right now'}
              </Text>
              <Text style={styles.emptyMessage}>
                {hasQuery
                  ? 'Check the spelling or try a shorter title.'
                  : 'Pull down or try again in a moment.'}
              </Text>
            </View>
          )
        }
        style={styles.list}
        contentContainerStyle={styles.listContent}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        initialNumToRender={8}
        windowSize={7}
      />
    </SafeAreaView>
  );
}

const styles = themedStyles(() => StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.bg.base,
  },
  searchBarWrap: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 6,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 46,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: colors.bg.raised,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: colors.text.primary,
    paddingVertical: 0,
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 112,
    maxWidth: 900,
    width: '100%',
    alignSelf: 'center',
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border.subtle,
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    paddingBottom: 8,
  },
  filterChip: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border.medium,
    backgroundColor: 'transparent',
  },
  filterChipActive: {
    backgroundColor: colors.accent.muted,
    borderColor: colors.accent.border,
  },
  filterText: {
    color: colors.text.secondary,
    fontSize: 11.5,
    fontWeight: '600',
  },
  filterTextActive: {
    color: colors.accent.primary,
  },
  surprise: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: colors.accent.primary,
  },
  surpriseText: {
    color: colors.bg.base,
    fontSize: 13,
    fontWeight: '800',
  },
  scopeRow: {
    flexDirection: 'row',
    gap: 8,
    paddingTop: 10,
    paddingBottom: 6,
  },
  scopeChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 16,
    backgroundColor: colors.bg.raised,
  },
  scopeChipActive: {
    backgroundColor: colors.accent.primary,
  },
  scopeText: {
    color: colors.text.secondary,
    fontSize: 13,
    fontWeight: '600',
  },
  scopeTextActive: {
    color: colors.bg.base,
    fontWeight: '700',
  },
  recents: {
    paddingTop: 8,
    paddingBottom: 4,
  },
  recentsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  recentsTitle: {
    color: colors.text.faint,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  recentsClear: {
    color: colors.accent.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  recentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 11,
  },
  recentText: {
    flex: 1,
    color: colors.text.primary,
    fontSize: 14,
  },
  genres: {
    marginHorizontal: -16,
    paddingTop: 6,
  },
  exploreTabs: {
    flexDirection: 'row',
    gap: 22,
    paddingTop: 14,
    paddingBottom: 4,
  },
  exploreTab: {
    paddingTop: 4,
  },
  exploreTabText: {
    color: colors.text.faint,
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  exploreTabTextActive: {
    color: colors.text.primary,
  },
  exploreTabLine: {
    height: 2,
    marginTop: 6,
    borderRadius: 1,
    backgroundColor: 'transparent',
  },
  exploreTabLineActive: {
    backgroundColor: colors.accent.primary,
  },
  empty: {
    alignItems: 'center',
    paddingTop: 64,
    paddingHorizontal: 24,
    gap: 8,
  },
  emptyTitle: {
    color: colors.text.primary,
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 6,
  },
  emptyMessage: {
    color: colors.text.secondary,
    fontSize: 13,
    textAlign: 'center',
  },
}));
