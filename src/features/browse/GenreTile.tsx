import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { haptic } from '../../utils/haptics';
import { genreIcon } from './genre-icons';
import { themedStyles } from '../../theme/themed';

type Props = {
  name: string;
  onPress: () => void;
  compact?: boolean;
};

/** Dark tile with the genre glyph cropped into the corner. */
export function GenreTile({ name, onPress, compact = false }: Props) {
  return (
    <Pressable
      onPress={() => { haptic.tap(); onPress(); }}
      accessibilityRole="button"
      accessibilityLabel={`Browse ${name}`}
      style={({ pressed }) => [styles.tile, compact ? styles.compact : styles.full, pressed && styles.pressed]}
    >
      <View style={styles.glyph} pointerEvents="none">
        <Ionicons name={genreIcon(name)} size={compact ? 52 : 72} color={colors.accent.primary} />
      </View>
      <View style={styles.bar} />
      <Text style={[styles.label, compact && styles.labelCompact]} numberOfLines={2}>{name}</Text>
    </Pressable>
  );
}

const styles = themedStyles(() => StyleSheet.create({
  tile: {
    overflow: 'hidden',
    justifyContent: 'flex-end',
    borderRadius: 14,
    backgroundColor: colors.bg.surface,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  full: { flex: 1, height: 84, padding: 14 },
  compact: { width: 126, height: 66, padding: 10 },
  pressed: { opacity: 0.8, transform: [{ scale: 0.97 }] },
  glyph: { position: 'absolute', right: -10, top: -8, opacity: 0.13, transform: [{ rotate: '-12deg' }] },
  bar: { position: 'absolute', left: 0, top: 14, bottom: 14, width: 3, borderTopRightRadius: 3, borderBottomRightRadius: 3, backgroundColor: colors.accent.primary },
  label: { color: colors.text.primary, fontSize: 14, fontWeight: '800', letterSpacing: -0.2 },
  labelCompact: { fontSize: 12.5 },
}));
