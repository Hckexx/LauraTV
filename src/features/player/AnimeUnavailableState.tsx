import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { themedStyles } from '../../theme/themed';

type Props = { message: string; onRetry?: () => void };

/** Shown instead of the player when an anime episode cannot be matched to a stream source. */
export function AnimeUnavailableState({ message, onRetry }: Props) {
  return (
    <View style={styles.wrap}>
      <Ionicons name="film-outline" size={32} color={colors.accent.primary} />
      <Text style={styles.title}>Can't play this one yet</Text>
      <Text style={styles.sub}>{message}</Text>
      {onRetry ? (
        <TouchableOpacity style={styles.button} onPress={onRetry} activeOpacity={0.8} accessibilityRole="button">
          <Ionicons name="refresh" size={14} color={colors.bg.base} />
          <Text style={styles.buttonText}>Retry</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = themedStyles(() => StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20, backgroundColor: colors.bg.card, gap: 6 },
  title: { fontSize: 15, fontWeight: '800', color: colors.text.primary, marginTop: 4 },
  sub: { fontSize: 11.5, color: colors.text.secondary, textAlign: 'center', maxWidth: 270 },
  button: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10, paddingHorizontal: 16, paddingVertical: 9, borderRadius: 999, backgroundColor: colors.accent.primary },
  buttonText: { fontSize: 12, fontWeight: '800', color: colors.bg.base },
}));
