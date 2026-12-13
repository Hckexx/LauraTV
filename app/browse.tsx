import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Icon } from '../src/components/common/Icon';
import { movieGenres, tvGenres } from '../src/config/genres';
import { GenreTile } from '../src/features/browse/GenreTile';
import { colors } from '../src/theme/colors';
import { haptic } from '../src/utils/haptics';
import { themedStyles } from '../src/theme/themed';

type Kind = 'movie' | 'tv';

export default function BrowseScreen() {
  const router = useRouter();
  const [kind, setKind] = useState<Kind>('movie');
  const genres = kind === 'movie' ? movieGenres : tvGenres;
  const rows = useMemo(() => genres, [genres]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12} style={styles.back} accessibilityLabel="Back">
          <Icon name="chevron-left" size={22} color={colors.text.primary} />
        </Pressable>
        <View>
          <Text style={styles.title}>Browse</Text>
          <Text style={styles.subtitle}>Find something by genre</Text>
        </View>
      </View>

      <View style={styles.segment}>
        {([['movie', 'Movies', 'film'], ['tv', 'Series', 'tv']] as const).map(([id, label, icon]) => {
          const active = kind === id;
          return (
            <Pressable
              key={id}
              onPress={() => { haptic.tap(); setKind(id); }}
              style={[styles.segmentItem, active && styles.segmentActive]}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
            >
              <Icon name={icon} size={16} color={active ? colors.bg.base : colors.text.secondary} />
              <Text style={[styles.segmentText, active && styles.segmentTextActive]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>

      <FlatList
        key={kind}
        data={rows}
        numColumns={2}
        keyExtractor={(g) => `${kind}:${g.id}`}
        columnWrapperStyle={styles.column}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <GenreTile
            name={item.name}
            onPress={() => router.push(`/genre/${kind}/${item.id}?name=${encodeURIComponent(item.name)}` as never)}
          />
        )}
      />
    </SafeAreaView>
  );
}

const styles = themedStyles(() => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg.base },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 14 },
  back: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg.surface },
  title: { color: colors.text.primary, fontSize: 22, fontWeight: '800', letterSpacing: -0.5 },
  subtitle: { color: colors.text.faint, fontSize: 12, marginTop: 1 },
  segment: { flexDirection: 'row', marginHorizontal: 16, marginBottom: 16, padding: 4, borderRadius: 14, backgroundColor: colors.bg.surface, borderWidth: 1, borderColor: colors.border.subtle },
  segmentItem: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, paddingVertical: 9, borderRadius: 10 },
  segmentActive: { backgroundColor: colors.accent.primary },
  segmentText: { color: colors.text.secondary, fontSize: 13, fontWeight: '700' },
  segmentTextActive: { color: colors.bg.base, fontWeight: '800' },
  list: { paddingHorizontal: 16, paddingBottom: 32, gap: 10 },
  column: { gap: 10 },
}));
