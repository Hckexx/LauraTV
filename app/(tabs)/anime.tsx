import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { Header } from '../../src/components/common/Header';
import { AnimeHero } from '../../src/features/anime/AnimeHero';
import { AnimeRow } from '../../src/features/anime/AnimeRow';
import {
  SEASONS, currentSeason, fetchAnimeHome, fetchAnimeSchedule, fetchSeasonAnime,
  type AnimeDay, type AnimeSeason,
} from '../../src/services/jikan';
import { colors } from '../../src/theme/colors';
import { haptic } from '../../src/utils/haptics';
import { themedStyles } from '../../src/theme/themed';

const STALE = 1000 * 60 * 15;
const DAYS: { id: AnimeDay; label: string }[] = [
  { id: 'monday', label: 'Mon' }, { id: 'tuesday', label: 'Tue' }, { id: 'wednesday', label: 'Wed' },
  { id: 'thursday', label: 'Thu' }, { id: 'friday', label: 'Fri' }, { id: 'saturday', label: 'Sat' },
  { id: 'sunday', label: 'Sun' },
];
const todayId = (): AnimeDay => (['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'] as const)[new Date().getDay()];

export default function AnimeScreen() {
  const now = useMemo(() => currentSeason(), []);
  const [season, setSeason] = useState<AnimeSeason>(now.season);
  const [day, setDay] = useState<AnimeDay>(todayId());
  const [refreshing, setRefreshing] = useState(false);

  // One request fills every row. Seasons other than the current one are fetched on demand.
  const home = useQuery({ queryKey: ['anime', 'home'], queryFn: fetchAnimeHome, staleTime: STALE, retry: 1 });
  const otherSeason = useQuery({
    queryKey: ['anime', 'season', now.year, season],
    queryFn: () => fetchSeasonAnime(now.year, season),
    enabled: season !== now.season,
    staleTime: STALE, retry: 1,
  });
  const schedule = useQuery({
    queryKey: ['anime', 'schedule', day],
    queryFn: () => fetchAnimeSchedule(day),
    staleTime: STALE, retry: 1,
  });

  const airing = home.data?.airing ?? [];
  const seasonItems = season === now.season ? home.data?.season ?? [] : otherSeason.data ?? [];
  const seasonLoading = season === now.season ? home.isLoading : otherSeason.isLoading;
  const seasonError = season === now.season ? home.isError : otherSeason.isError;
  const featured = useMemo(() => airing.filter((a) => a.posterUrl).slice(0, 5), [airing]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([home.refetch(), schedule.refetch(), season !== now.season ? otherSeason.refetch() : null]);
    setRefreshing(false);
  }, [home, schedule, otherSeason, season, now.season]);

  const seasonChips = (
    <View style={styles.chipRow}>
      {SEASONS.map((s) => {
        const active = s.id === season;
        return (
          <Pressable
            key={s.id}
            onPress={() => { haptic.tap(); setSeason(s.id); }}
            style={[styles.chip, active && styles.chipActive]}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
          >
            <Text style={[styles.chipText, active && styles.chipTextActive]}>{s.label} {now.year}</Text>
          </Pressable>
        );
      })}
    </View>
  );

  const dayChips = (
    <View style={styles.chipRow}>
      {DAYS.map((d) => {
        const active = d.id === day;
        return (
          <Pressable
            key={d.id}
            onPress={() => { haptic.tap(); setDay(d.id); }}
            style={[styles.chip, active && styles.chipActive]}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
          >
            <Text style={[styles.chipText, active && styles.chipTextActive]}>{d.id === todayId() ? 'Today' : d.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );

  const retryHome = () => void home.refetch();

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <Header />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={colors.accent.primary} />}
      >
        <AnimeHero items={featured} isLoading={home.isLoading} />

        <AnimeRow title="Airing Now" subtitle="Currently releasing, ranked by score" items={airing} isLoading={home.isLoading} isError={home.isError} onRetry={retryHome} />
        <AnimeRow
          title="Airing Schedule"
          subtitle="What releases on each day of the week"
          header={dayChips}
          items={schedule.data ?? []}
          isLoading={schedule.isLoading}
          isError={schedule.isError}
          onRetry={() => void schedule.refetch()}
        />
        <AnimeRow
          title="Seasonal"
          subtitle="Browse any season of the year"
          header={seasonChips}
          items={seasonItems}
          isLoading={seasonLoading}
          isError={seasonError}
          onRetry={season === now.season ? retryHome : () => void otherSeason.refetch()}
        />
        <AnimeRow title="Top Rated" subtitle="All-time highest scored" items={home.data?.top ?? []} isLoading={home.isLoading} isError={home.isError} onRetry={retryHome} />
        <AnimeRow title="Most Popular" items={home.data?.popular ?? []} isLoading={home.isLoading} isError={home.isError} onRetry={retryHome} />
        <AnimeRow title="Coming Soon" items={home.data?.upcoming ?? []} isLoading={home.isLoading} isError={home.isError} onRetry={retryHome} />
        <Text style={styles.credit}>Anime data from MyAnimeList and AniList</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = themedStyles(() => StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.bg.base },
  content: { paddingBottom: 112 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 16, marginBottom: 14 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, backgroundColor: colors.bg.surface, borderWidth: 1, borderColor: colors.border.subtle },
  chipActive: { backgroundColor: colors.accent.muted, borderColor: colors.accent.border },
  chipText: { color: colors.text.secondary, fontSize: 12, fontWeight: '600' },
  chipTextActive: { color: colors.accent.primary, fontWeight: '800' },
  credit: { color: colors.text.faint, fontSize: 10.5, textAlign: 'center', marginTop: 30 },
}));
