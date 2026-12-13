import React from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { colors } from '../../theme/colors';
import { ContinueWatchingCard } from './ContinueWatchingCard';
import type { ContinueWatchingRecord } from './types';
import { themedStyles } from '../../theme/themed';

type Props = {
  records: ContinueWatchingRecord[];
  onRemove: (record: ContinueWatchingRecord) => void;
  onMarkWatched?: (record: ContinueWatchingRecord) => void;
};

export function ContinueWatchingRow({ records, onRemove, onMarkWatched }: Props) {
  if (records.length === 0) return null;

  return (
    <View style={styles.section}>
      <Text style={styles.heading}>Continue Watching</Text>
      <FlatList
        horizontal
        data={records}
        keyExtractor={(record) => `${record.mediaType}:${record.mediaId}`}
        renderItem={({ item }) => <ContinueWatchingCard record={item} onRemove={onRemove} onMarkWatched={onMarkWatched} />}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
      />
    </View>
  );
}

const styles = themedStyles(() => StyleSheet.create({
  section: {
    marginTop: 32,
  },
  heading: {
    marginHorizontal: 16,
    marginBottom: 14,
    color: colors.text.primary,
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  row: {
    paddingHorizontal: 16,
  },
  separator: {
    width: 12,
  },
}));
