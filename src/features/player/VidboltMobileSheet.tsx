import React, { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { groupVidboltOptions, type VidboltOption, type VidboltPanel } from './vidbolt';
import { themedStyles } from '../../theme/themed';

type Props = {
  panel: VidboltPanel | null;
  landscape?: boolean;
  onSelect: (row: VidboltOption) => void;
  onClose: () => void;
};

export function VidboltMobileSheet({ panel, landscape = false, onSelect, onClose }: Props) {
  const tabs = useMemo(() => groupVidboltOptions(panel?.options ?? []), [panel]);
  const [activeTab, setActiveTab] = useState<string | undefined>();

  useEffect(() => {
    if (!panel) return;
    const initial =
      panel.initialGroup && tabs.some((tab) => tab.name === panel.initialGroup)
        ? panel.initialGroup
        : tabs[0]?.name;
    setActiveTab(initial);
  }, [panel, tabs]);

  const rows = tabs.find((tab) => tab.name === activeTab)?.rows ?? [];

  return (
    <Modal
      visible={!!panel}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      supportedOrientations={['portrait', 'landscape']}
      statusBarTranslucent
    >
      <View style={[styles.root, landscape && styles.rootLandscape]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close settings" />
        <View style={[styles.sheet, landscape && styles.sheetLandscape]}>
          <View style={styles.grabber} />
          <View style={styles.header}>
            <Text style={styles.title}>Player settings</Text>
            <Pressable onPress={onClose} hitSlop={10} style={styles.closeButton} accessibilityRole="button">
              <Ionicons name="close" size={18} color={colors.text.secondary} />
            </Pressable>
          </View>

          {tabs.length > 1 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.tabScroll}
              contentContainerStyle={styles.tabRow}
            >
              {tabs.map((tab) => {
                const active = tab.name === activeTab;
                return (
                  <Pressable
                    key={tab.name}
                    onPress={() => setActiveTab(tab.name)}
                    style={[styles.tab, active && styles.tabActive]}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: active }}
                  >
                    <Text style={[styles.tabText, active && styles.tabTextActive]}>{tab.name}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          ) : null}

          <ScrollView style={styles.list} contentContainerStyle={styles.listContent} showsVerticalScrollIndicator={false}>
            {rows.length === 0 ? (
              <Text style={styles.empty}>No options available for this title.</Text>
            ) : (
              rows.map((row) => (
                <Pressable
                  key={`${row.option}:${row.value}`}
                  onPress={() => onSelect(row)}
                  style={({ pressed }) => [styles.row, row.selected && styles.rowSelected, pressed && styles.rowPressed]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: !!row.selected }}
                >
                  <Text style={[styles.rowLabel, row.selected && styles.rowLabelSelected]} numberOfLines={1}>
                    {row.label}
                  </Text>
                  {row.selected ? <Ionicons name="checkmark-circle" size={20} color={colors.accent.primary} /> : null}
                </Pressable>
              ))
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = themedStyles(() => StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.55)' },
  rootLandscape: { alignItems: 'flex-end', justifyContent: 'flex-end' },
  sheet: {
    maxHeight: '70%',
    backgroundColor: colors.bg.surface,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: colors.border.subtle,
    paddingBottom: 16,
  },
  sheetLandscape: { width: 380, maxHeight: '100%', height: '100%', borderTopRightRadius: 0, borderTopLeftRadius: 22, borderBottomLeftRadius: 22 },
  grabber: { alignSelf: 'center', width: 38, height: 4, borderRadius: 2, marginTop: 10, backgroundColor: colors.border.medium },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 14, paddingBottom: 6 },
  title: { color: colors.text.primary, fontSize: 17, fontWeight: '700', letterSpacing: -0.2 },
  closeButton: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg.raised },
  tabScroll: { flexGrow: 0 },
  tabRow: { paddingHorizontal: 16, paddingVertical: 10, gap: 8 },
  tab: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999, backgroundColor: colors.bg.raised, borderWidth: 1, borderColor: colors.border.subtle },
  tabActive: { backgroundColor: colors.accent.primary, borderColor: colors.accent.primary },
  tabText: { color: colors.text.secondary, fontSize: 12, fontWeight: '600' },
  tabTextActive: { color: colors.bg.base, fontWeight: '800' },
  list: { flexGrow: 0 },
  listContent: { paddingHorizontal: 16, paddingTop: 4, paddingBottom: 8, gap: 6 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, paddingVertical: 13, borderRadius: 12, backgroundColor: colors.bg.raised, borderWidth: 1, borderColor: 'transparent' },
  rowSelected: { backgroundColor: colors.accent.muted, borderColor: colors.accent.border },
  rowPressed: { opacity: 0.75 },
  rowLabel: { flex: 1, color: colors.text.primary, fontSize: 14, fontWeight: '500', marginRight: 10 },
  rowLabelSelected: { color: colors.accent.primary, fontWeight: '700' },
  empty: { color: colors.text.faint, fontSize: 13, textAlign: 'center', paddingVertical: 24 },
}));
