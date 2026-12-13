import React from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { movieGenres } from '../../config/genres';
import { Icon } from '../../components/common/Icon';
import { colors } from '../../theme/colors';
import { GenreTile } from './GenreTile';
import { themedStyles } from '../../theme/themed';

const FEATURED_IDS = [28, 35, 18, 27, 878, 10749, 53, 16, 12, 80];

export function BrowseStrip() {
  const router = useRouter();
  const genres = FEATURED_IDS.map((id) => movieGenres.find((g) => g.id === id)).filter(
    (g): g is NonNullable<typeof g> => !!g,
  );

  return (
    <View style={styles.section}>
      <View style={styles.headingRow}>
        <Text style={styles.heading}>Browse by Genre</Text>
        <Pressable onPress={() => router.push('/browse')} hitSlop={8} style={styles.action} accessibilityRole="button">
          <Text style={styles.actionText}>All genres</Text>
          <Icon name="chevron-right" size={14} color={colors.accent.primary} />
        </Pressable>
      </View>
      <FlatList
        horizontal
        data={genres}
        keyExtractor={(g) => String(g.id)}
        renderItem={({ item }) => (
          <GenreTile compact name={item.name} onPress={() => router.push(`/genre/movie/${item.id}?name=${encodeURIComponent(item.name)}` as never)} />
        )}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.list}
        ItemSeparatorComponent={() => <View style={{ width: 10 }} />}
      />
    </View>
  );
}

const styles = themedStyles(() => StyleSheet.create({
  section: { marginTop: 26 },
  headingRow: { minHeight: 28, marginHorizontal: 16, marginBottom: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heading: { color: colors.text.primary, fontSize: 17, fontWeight: '800', letterSpacing: -0.4 },
  action: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  actionText: { color: colors.accent.primary, fontSize: 12, fontWeight: '600' },
  list: { paddingHorizontal: 16 },
}));
