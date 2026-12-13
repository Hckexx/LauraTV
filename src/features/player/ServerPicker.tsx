import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import type { ProviderId } from '../../types/provider';
import { themedStyles } from '../../theme/themed';

type Option = { id: ProviderId; name: string };

type Props = {
  options: readonly Option[];
  activeId: ProviderId;
  onSelect: (id: ProviderId) => void;
  /** Reloads the current server, keeping the episode and position. */
  onRefresh?: () => void;
  /** Hidden diagnostics: long-press the SERVERS label. */
  onLabelLongPress?: () => void;
};

export function ServerPicker({ options, activeId, onSelect, onRefresh, onLabelLongPress }: Props) {
  return (
    <View style={styles.section}>
      <View style={styles.labelRow}>
        <Text style={styles.label} onLongPress={onLabelLongPress} suppressHighlighting>SERVERS</Text>
        {onRefresh ? (
          <TouchableOpacity
            style={styles.refresh}
            onPress={onRefresh}
            activeOpacity={0.7}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel="Refresh this server"
          >
            <Ionicons name="refresh" size={12} color={colors.accent.primary} />
            <Text style={styles.refreshText}>Refresh</Text>
          </TouchableOpacity>
        ) : null}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {options.map((p) => {
          const active = activeId === p.id;
          return (
            <TouchableOpacity
              key={p.id}
              style={[styles.tab, active && styles.tabActive]}
              onPress={() => onSelect(p.id)}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
            >
              {p.id === 'vidbolt' ? (
                <Ionicons name="flash" size={12} color={active ? colors.bg.base : colors.accent.primary} />
              ) : null}
              <Text style={[styles.tabText, active && styles.tabTextActive]}>{p.name}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = themedStyles(() => StyleSheet.create({
  section: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
    backgroundColor: colors.bg.base,
  },
  labelRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, marginBottom: 6 },
  label: { fontSize: 9, fontWeight: '800', color: colors.text.faint, letterSpacing: 1 },
  refresh: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  refreshText: { fontSize: 11, fontWeight: '700', color: colors.accent.primary },
  row: { paddingHorizontal: 14, gap: 6 },
  tab: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999,
    backgroundColor: colors.bg.surface, borderWidth: 1, borderColor: colors.border.subtle,
  },
  tabActive: { backgroundColor: colors.accent.primary, borderColor: colors.accent.primary },
  tabText: { fontSize: 11, fontWeight: '600', color: colors.text.secondary },
  tabTextActive: { color: colors.bg.base, fontWeight: '800' },
}));
