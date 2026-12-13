import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors } from '../../theme/colors';
import { themedStyles } from '../../theme/themed';
import type { AnimeAudio } from '../../types/provider';

type Props = { value: AnimeAudio; onChange: (next: AnimeAudio) => void };

export function AudioSwitch({ value, onChange }: Props) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>Audio</Text>
      <View style={styles.track}>
        {(['sub', 'dub'] as const).map((a) => {
          const active = value === a;
          return (
            <TouchableOpacity
              key={a}
              activeOpacity={0.8}
              onPress={() => onChange(a)}
              style={[styles.option, active && styles.optionActive]}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
            >
              <Text style={[styles.optionText, active && styles.optionTextActive]}>{a === 'sub' ? 'Sub' : 'Dub'}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
      <Text style={styles.hint}>Separate streams. Try the other if one is missing.</Text>
    </View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingTop: 10, flexWrap: 'wrap' },
    label: { color: colors.text.secondary, fontSize: 13, fontWeight: '600' },
    track: { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.07)', borderRadius: 999, padding: 3 },
    option: { paddingHorizontal: 16, paddingVertical: 6, borderRadius: 999 },
    optionActive: { backgroundColor: colors.accent.primary },
    optionText: { color: colors.text.secondary, fontSize: 13, fontWeight: '600' },
    optionTextActive: { color: '#14110a' },
    hint: { color: colors.text.faint, fontSize: 11, flexShrink: 1 },
  }),
);
