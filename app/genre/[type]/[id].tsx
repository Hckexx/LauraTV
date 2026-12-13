import React from 'react';
import { StyleSheet, Text, View, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { ErrorState } from '../../../src/components/common/ErrorState';
import { Icon } from '../../../src/components/common/Icon';
import { MediaGridSkeleton } from '../../../src/components/common/Skeleton';
import { MediaGrid } from '../../../src/components/media/MediaGrid';
import { fetchMoviesByGenre, fetchTVShowsByGenre } from '../../../src/services/media-api';
import { colors } from '../../../src/theme/colors';
import { themedStyles } from '../../../src/theme/themed';

export default function GenreScreen() {
  const router = useRouter();
  const { type, id, name } = useLocalSearchParams<{ type: string; id: string; name?: string }>();
  const kind = type === 'tv' ? 'tv' : 'movie';
  const genreId = Number(id);

  const query = useQuery({
    queryKey: ['genre', kind, genreId],
    queryFn: () => (kind === 'tv' ? fetchTVShowsByGenre(genreId) : fetchMoviesByGenre(genreId)),
    enabled: genreId > 0,
  });

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12} style={styles.back} accessibilityLabel="Back">
          <Icon name="chevron-left" size={22} color={colors.text.primary} />
        </Pressable>
        <View>
          <Text style={styles.title}>{name || 'Genre'}</Text>
          <Text style={styles.subtitle}>{kind === 'tv' ? 'Series' : 'Movies'}</Text>
        </View>
      </View>

      {query.isLoading ? (
        <MediaGridSkeleton count={6} />
      ) : query.isError ? (
        <ErrorState onRetry={() => void query.refetch()} />
      ) : (
        <MediaGrid
          items={query.data ?? []}
          mediaType={kind}
          refreshing={query.isRefetching}
          onRefresh={() => void query.refetch()}
          emptyTitle="Nothing here yet"
          emptyMessage="Try another genre."
        />
      )}
    </SafeAreaView>
  );
}

const styles = themedStyles(() => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg.base },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 12 },
  back: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg.surface },
  title: { color: colors.text.primary, fontSize: 22, fontWeight: '800', letterSpacing: -0.5 },
  subtitle: { color: colors.text.faint, fontSize: 12, marginTop: 1 },
}));
