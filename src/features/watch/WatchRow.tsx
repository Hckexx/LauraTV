import React from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Skeleton } from '../../components/common/Skeleton';
import { colors } from '../../theme/colors';
import type { WatchDiscoveryItem } from './category-service';
import { WatchPosterCard } from './WatchPosterCard';
import { themedStyles } from '../../theme/themed';

type Props = {
  title: string;
  items: WatchDiscoveryItem[];
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
  actionLabel?: string;
  onAction?: () => void;
};

export function WatchRow({
  title,
  items,
  isLoading = false,
  isError = false,
  onRetry,
  actionLabel,
  onAction,
}: Props) {
  return (
    <View style={styles.section}>
      <View style={styles.headingRow}>
        <View style={styles.headingLeft}>
          <View style={styles.headingBar} />
          <Text style={styles.heading}>{title}</Text>
        </View>
        {actionLabel && onAction ? (
          <Pressable onPress={onAction} hitSlop={8} accessibilityRole="button">
            <Text style={styles.action}>{actionLabel} ›</Text>
          </Pressable>
        ) : null}
      </View>

      {isLoading ? (
        <View style={styles.skeletonRow}>
          {[0, 1, 2, 3].map((item) => (
            <View key={item} style={styles.skeleton}>
              <Skeleton width="100%" height={156} borderRadius={11} />
              <Skeleton width="78%" height={9} borderRadius={4} style={{ marginTop: 8 }} />
              <Skeleton width="45%" height={8} borderRadius={4} style={{ marginTop: 6 }} />
            </View>
          ))}
        </View>
      ) : isError ? (
        <Pressable onPress={onRetry} style={styles.errorRow} accessibilityRole="button">
          <Text style={styles.errorText}>This row is unavailable. Tap to retry.</Text>
        </Pressable>
      ) : items.length > 0 ? (
        <FlatList
          horizontal
          data={items}
          keyExtractor={(item) => `${item.media_type}:${item.id}`}
          renderItem={({ item }) => <WatchPosterCard item={item} />}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.list}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          initialNumToRender={6}
          windowSize={4}
        />
      ) : (
        <Text style={styles.emptyText}>Nothing saved here yet.</Text>
      )}
    </View>
  );
}

const styles = themedStyles(() => StyleSheet.create({
  section: {
    marginTop: 30,
  },
  headingRow: {
    minHeight: 28,
    marginHorizontal: 16,
    marginBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headingBar: {
    width: 3,
    height: 16,
    borderRadius: 2,
    backgroundColor: colors.accent.primary,
  },
  heading: {
    color: colors.text.primary,
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  action: {
    color: colors.accent.primary,
    fontSize: 12,
    fontWeight: '600',
  },
  list: {
    paddingHorizontal: 16,
  },
  separator: {
    width: 12,
  },
  skeletonRow: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 16,
    overflow: 'hidden',
  },
  skeleton: {
    width: 104,
  },
  errorRow: {
    marginHorizontal: 16,
    paddingVertical: 14,
  },
  errorText: {
    color: colors.text.secondary,
    fontSize: 12,
  },
  emptyText: {
    marginHorizontal: 16,
    color: colors.text.faint,
    fontSize: 12,
  },
}));
