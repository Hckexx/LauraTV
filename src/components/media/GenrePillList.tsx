import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { colors } from '../../theme/colors';
import type { Genre } from '../../types/genres';
import { themedStyles } from '../../theme/themed';

interface GenrePillListProps {
  genres: Genre[];
  selectedGenreId: number | null;
  onSelectGenre: (genreId: number) => void;
}

export const GenrePillList: React.FC<GenrePillListProps> = ({
  genres,
  selectedGenreId,
  onSelectGenre,
}) => {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}
    >
      {genres.map((genre) => {
        const isSelected = selectedGenreId === genre.id;
        return (
          <TouchableOpacity
            key={genre.id}
            style={[styles.pill, isSelected && styles.selectedPill]}
            onPress={() => onSelectGenre(genre.id)}
            activeOpacity={0.7}
          >
            <Text style={[styles.pillText, isSelected && styles.selectedPillText]}>
              {genre.name}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
};

const styles = themedStyles(() => StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingVertical: 4,
    gap: 8,
  },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 16,
    backgroundColor: colors.bg.raised,
  },
  selectedPill: {
    backgroundColor: colors.accent.muted,
    borderColor: colors.accent.border,
  },
  pillText: {
    fontSize: 12,
    color: colors.text.secondary,
    fontWeight: '600',
  },
  selectedPillText: {
    color: colors.accent.primary,
    fontWeight: '700',
  },
}));
