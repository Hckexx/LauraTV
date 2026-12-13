import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Animated, Easing, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { FadeOverlay } from '../../src/components/common/FadeOverlay';
import { Icon } from '../../src/components/common/Icon';
import { Skeleton } from '../../src/components/common/Skeleton';
import { fetchAnimeDetails, fetchAnimeEpisodes, type AnimeEpisode } from '../../src/services/jikan';
import { getContinueWatching } from '../../src/features/progress/storage';
import { colors } from '../../src/theme/colors';
import { haptic } from '../../src/utils/haptics';
import { themedStyles } from '../../src/theme/themed';

const RANGE_SIZE = 50;

const formatDate = (iso?: string) => {
  if (!iso) return '';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
};

export default function AnimeDetailScreen() {
  const router = useRouter();
  const { malId: rawId } = useLocalSearchParams<{ malId: string }>();
  const malId = Number(rawId);
  const [range, setRange] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [resumeEpisode, setResumeEpisode] = useState<number | null>(null);
  const zoom = useMemo(() => new Animated.Value(1), []);

  useEffect(() => {
    const anim = Animated.timing(zoom, { toValue: 1.1, duration: 10000, easing: Easing.out(Easing.quad), useNativeDriver: true });
    anim.start();
    return () => anim.stop();
  }, [zoom]);

  const details = useQuery({ queryKey: ['anime', 'detail', malId], queryFn: () => fetchAnimeDetails(malId), enabled: malId > 0, staleTime: 1000 * 60 * 30 });
  const episodesQuery = useQuery({ queryKey: ['anime', 'episodes', malId], queryFn: () => fetchAnimeEpisodes(malId), enabled: malId > 0, staleTime: 1000 * 60 * 30 });

  useFocusEffect(useCallback(() => {
    void getContinueWatching().then((records) => {
      const record = records.find((r) => r.mediaType === 'mal' && r.mediaId === malId);
      setResumeEpisode(record?.episode ?? null);
    });
  }, [malId]));

  const anime = details.data;

  // Prefer the real episode list; otherwise fall back to a numbered list from the known count.
  const episodes = useMemo<AnimeEpisode[]>(() => {
    const listed = episodesQuery.data ?? [];
    if (listed.length > 0) return listed;
    if (!anime) return [];
    const count = anime.episodes && anime.episodes > 0 ? anime.episodes : anime.type === 'Movie' ? 1 : 12;
    return Array.from({ length: Math.min(count, 500) }, (_, i) => ({ number: i + 1, title: `Episode ${i + 1}` }));
  }, [episodesQuery.data, anime]);

  const ranges = Math.ceil(episodes.length / RANGE_SIZE);
  const visible = episodes.slice(range * RANGE_SIZE, (range + 1) * RANGE_SIZE);
  const startEpisode = resumeEpisode ?? 1;

  const play = (episode: number) => {
    haptic.light();
    router.push(`/watch/${malId}?type=mal&episode=${episode}` as never);
  };

  const meta = anime
    ? [anime.type, anime.year, anime.episodes ? `${anime.episodes} eps` : undefined, anime.duration?.replace(' per ep', '')].filter(Boolean).join('  ·  ')
    : '';

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          {anime?.posterUrl ? (
            <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ scale: zoom }] }]}>
              <Image source={{ uri: anime.posterUrl }} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition="top" transition={220} />
            </Animated.View>
          ) : null}
          <FadeOverlay style={styles.fade} steps={28} />
          <Pressable onPress={() => router.back()} style={styles.back} hitSlop={10} accessibilityLabel="Back">
            <Icon name="chevron-left" size={20} color={colors.text.primary} />
          </Pressable>
          <View style={styles.heroText}>
            {anime ? (
              <>
                <Text style={styles.meta}>{meta}{anime.score ? `  ·  ★ ${anime.score.toFixed(1)}` : ''}</Text>
                <Text style={styles.title} numberOfLines={3}>{anime.title}</Text>
                {anime.titleJapanese ? <Text style={styles.jp} numberOfLines={1}>{anime.titleJapanese}</Text> : null}
              </>
            ) : (
              <Skeleton width="70%" height={28} borderRadius={6} />
            )}
          </View>
        </View>

        {anime ? (
          <View style={styles.body}>
            {anime.genres.length > 0 ? (
              <View style={styles.chips}>
                {anime.genres.map((g) => <View key={g} style={styles.chip}><Text style={styles.chipText}>{g}</Text></View>)}
              </View>
            ) : null}

            <Pressable
              onPress={() => play(startEpisode)}
              style={({ pressed }) => [styles.playButton, pressed && styles.pressed]}
              accessibilityRole="button"
            >
              <Icon name="play" size={17} color={colors.bg.base} />
              <Text style={styles.playText}>{resumeEpisode ? `Continue · Episode ${resumeEpisode}` : 'Play Episode 1'}</Text>
            </Pressable>

            {anime.synopsis ? (
              <Pressable onPress={() => setExpanded((v) => !v)}>
                <Text style={styles.synopsis} numberOfLines={expanded ? undefined : 4}>{anime.synopsis.replace(/\[Written by MAL Rewrite\]/i, '').trim()}</Text>
                <Text style={styles.more}>{expanded ? 'Show less' : 'Read more'}</Text>
              </Pressable>
            ) : null}

            <View style={styles.episodesHeader}>
              <Text style={styles.sectionTitle}>Episodes</Text>
              <Text style={styles.count}>{episodes.length} total</Text>
            </View>

            {ranges > 1 ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rangeRow}>
                {Array.from({ length: ranges }, (_, i) => {
                  const from = i * RANGE_SIZE + 1;
                  const to = Math.min(episodes.length, (i + 1) * RANGE_SIZE);
                  const active = i === range;
                  return (
                    <Pressable key={i} onPress={() => { haptic.tap(); setRange(i); }} style={[styles.rangeChip, active && styles.rangeChipActive]}>
                      <Text style={[styles.rangeText, active && styles.rangeTextActive]}>{from}–{to}</Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            ) : null}

            {episodesQuery.isLoading ? (
              [0, 1, 2, 3].map((i) => <Skeleton key={i} width="100%" height={58} borderRadius={12} style={{ marginBottom: 8 }} />)
            ) : (
              visible.map((ep) => {
                const isCurrent = ep.number === resumeEpisode;
                return (
                  <Pressable
                    key={ep.number}
                    onPress={() => play(ep.number)}
                    style={({ pressed }) => [styles.episode, isCurrent && styles.episodeCurrent, pressed && styles.episodePressed]}
                    accessibilityRole="button"
                    accessibilityLabel={`Play episode ${ep.number}`}
                  >
                    <View style={[styles.number, isCurrent && styles.numberCurrent]}>
                      <Text style={[styles.numberText, isCurrent && styles.numberTextCurrent]}>{ep.number}</Text>
                    </View>
                    <View style={styles.episodeText}>
                      <Text style={styles.episodeTitle} numberOfLines={1}>{ep.title}</Text>
                      <Text style={styles.episodeMeta} numberOfLines={1}>
                        {[formatDate(ep.aired), ep.filler ? 'Filler' : undefined, ep.recap ? 'Recap' : undefined].filter(Boolean).join('  ·  ')}
                      </Text>
                    </View>
                    <Icon name="play" size={14} color={isCurrent ? colors.accent.primary : colors.text.faint} />
                  </Pressable>
                );
              })
            )}
          </View>
        ) : details.isError ? (
          <Pressable onPress={() => void details.refetch()} style={styles.error}>
            <Text style={styles.errorText}>Couldn't load this anime. Tap to retry.</Text>
          </Pressable>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const HERO_H = 400;
const styles = themedStyles(() => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg.base },
  content: { paddingBottom: 40 },
  hero: { height: HERO_H, justifyContent: 'flex-end', overflow: 'hidden', backgroundColor: colors.bg.surface },
  fade: { bottom: 0, height: HERO_H * 0.75 },
  back: { position: 'absolute', top: 10, left: 14, width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.5)' },
  heroText: { paddingHorizontal: 16, paddingBottom: 16 },
  meta: { color: colors.text.secondary, fontSize: 12, fontWeight: '600', marginBottom: 6 },
  title: { color: colors.text.primary, fontSize: 28, fontWeight: '800', letterSpacing: -0.7, lineHeight: 32 },
  jp: { color: colors.text.faint, fontSize: 12, marginTop: 4 },
  body: { paddingHorizontal: 16 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 16 },
  chip: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, backgroundColor: colors.bg.surface, borderWidth: 1, borderColor: colors.border.subtle },
  chipText: { color: colors.text.secondary, fontSize: 11, fontWeight: '600' },
  playButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 13, borderRadius: 12, backgroundColor: colors.accent.primary },
  playText: { color: colors.bg.base, fontSize: 14.5, fontWeight: '800' },
  pressed: { opacity: 0.8, transform: [{ scale: 0.98 }] },
  synopsis: { color: colors.text.secondary, fontSize: 13, lineHeight: 20, marginTop: 18 },
  more: { color: colors.accent.primary, fontSize: 12, fontWeight: '700', marginTop: 6 },
  episodesHeader: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 28, marginBottom: 12 },
  sectionTitle: { color: colors.text.primary, fontSize: 18, fontWeight: '800', letterSpacing: -0.4 },
  count: { color: colors.text.faint, fontSize: 12 },
  rangeRow: { gap: 8, paddingBottom: 12 },
  rangeChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: colors.bg.surface, borderWidth: 1, borderColor: colors.border.subtle },
  rangeChipActive: { backgroundColor: colors.accent.muted, borderColor: colors.accent.border },
  rangeText: { color: colors.text.secondary, fontSize: 12, fontWeight: '600' },
  rangeTextActive: { color: colors.accent.primary, fontWeight: '800' },
  episode: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, marginBottom: 8, borderRadius: 12, backgroundColor: colors.bg.surface, borderWidth: 1, borderColor: colors.border.subtle },
  episodeCurrent: { borderColor: colors.accent.border, backgroundColor: colors.accent.muted },
  episodePressed: { opacity: 0.75 },
  number: { width: 38, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg.raised },
  numberCurrent: { backgroundColor: colors.accent.primary },
  numberText: { color: colors.text.primary, fontSize: 13, fontWeight: '800' },
  numberTextCurrent: { color: colors.bg.base },
  episodeText: { flex: 1 },
  episodeTitle: { color: colors.text.primary, fontSize: 13.5, fontWeight: '600' },
  episodeMeta: { color: colors.text.faint, fontSize: 11, marginTop: 2 },
  error: { margin: 16, padding: 20, borderRadius: 12, backgroundColor: colors.bg.surface, alignItems: 'center' },
  errorText: { color: colors.text.faint, fontSize: 13 },
}));
