import React from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Skeleton } from '../../components/common/Skeleton';
import type { AnimeItem } from '../../services/jikan';
import { colors } from '../../theme/colors';
import { AnimePosterCard } from './AnimePosterCard';
import { themedStyles } from '../../theme/themed';

type Props = {
  title: string;
  subtitle?: string;
  items: AnimeItem[];
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
  header?: React.ReactNode;
};

export function AnimeRow({ title, subtitle, items, isLoading, isError, onRetry, header }: Props) {
  return (
    <View style={styles.section}>
      <View style={styles.headingBlock}>
        <Text style={styles.heading}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      {header}
      {isLoading ? (
        <View style={styles.skeletonRow}>
          {[0, 1, 2].map((i) => (
            <View key={i} style={styles.skeletonItem}>
              <Skeleton width="100%" height={156} borderRadius={8} />
              <Skeleton width="80%" height={9} borderRadius={4} style={{ marginTop: 8 }} />
            </View>
          ))}
        </View>
      ) : isError ? (
        <Pressable onPress={onRetry} style={styles.errorRow} accessibilityRole="button">
          <Text style={styles.errorText}>This row is unavailable. Tap to retry.</Text>
        </Pressable>
      ) : (
        <FlatList
          horizontal
          data={items}
          keyExtractor={(item) => String(item.malId)}
          renderItem={({ item }) => <AnimePosterCard item={item} />}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.list}
          ItemSeparatorComponent={() => <View style={{ width: 10 }} />}
          initialNumToRender={6}
          windowSize={4}
        />
      )}
    </View>
  );
}

const styles = themedStyles(() => StyleSheet.create({
  section: { marginTop: 26 },
  headingBlock: { marginHorizontal: 16, marginBottom: 12 },
  heading: { color: colors.text.primary, fontSize: 17, fontWeight: '800', letterSpacing: -0.4 },
  subtitle: { color: colors.text.faint, fontSize: 11.5, marginTop: 2 },
  list: { paddingHorizontal: 16 },
  skeletonRow: { flexDirection: 'row', gap: 10, paddingHorizontal: 16 },
  skeletonItem: { width: 104 },
  errorRow: { marginHorizontal: 16, paddingVertical: 18, borderRadius: 10, backgroundColor: colors.bg.surface, alignItems: 'center' },
  errorText: { color: colors.text.faint, fontSize: 12 },
}));
