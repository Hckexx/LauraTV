import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { themedStyles } from '../../theme/themed';
import { WHATS_NEW } from './notes';

const SEEN_KEY = '@laura_whatsnew_seen_v1';

/**
 * Shows the release notes once after an update. A fresh install never sees it (nothing is "new" yet),
 * and a failed read of storage just means no sheet.
 */
export function WhatsNewGate() {
  const version = Constants.expoConfig?.version ?? '';
  const [open, setOpen] = React.useState(false);
  const notes = WHATS_NEW[version];

  React.useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const seen = await AsyncStorage.getItem(SEEN_KEY);
        if (seen === version) return;
        await AsyncStorage.setItem(SEEN_KEY, version);
        // Only people who had an earlier version installed see the sheet.
        if (seen && notes && alive) setOpen(true);
      } catch {
        // no sheet
      }
    })();
    return () => { alive = false; };
  }, [version, notes]);

  if (!notes) return null;
  const close = () => setOpen(false);

  return (
    <Modal transparent visible={open} animationType="fade" statusBarTranslucent onRequestClose={close}>
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityLabel="Close" />
        <View style={styles.card}>
          <View style={styles.head}>
            <Ionicons name="sparkles-outline" size={20} color={colors.accent.primary} />
            <Text style={styles.label}>UPDATED</Text>
          </View>
          <Text style={styles.title}>{notes.title}</Text>
          <ScrollView style={styles.body} showsVerticalScrollIndicator={false} bounces={false}>
            {notes.points.map((p) => (
              <View key={p} style={styles.row}>
                <View style={styles.dot} />
                <Text style={styles.point}>{p}</Text>
              </View>
            ))}
          </ScrollView>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel="Got it" activeOpacity={0.85} onPress={close} style={styles.button}>
            <Text style={styles.buttonText}>Got it</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = themedStyles(() => StyleSheet.create({
  overlay: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18, backgroundColor: 'rgba(0,0,0,0.72)' },
  card: { width: '100%', maxWidth: 440, maxHeight: '76%', padding: 20, borderRadius: 26, backgroundColor: colors.bg.card, borderWidth: 1, borderColor: colors.border.subtle },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  label: { color: colors.accent.primary, fontSize: 11, fontWeight: '900', letterSpacing: 1.8 },
  title: { color: colors.text.primary, fontSize: 23, lineHeight: 29, fontWeight: '800', letterSpacing: -0.5 },
  body: { marginTop: 12, flexShrink: 1 },
  row: { flexDirection: 'row', gap: 10, marginBottom: 10 },
  dot: { width: 6, height: 6, borderRadius: 3, marginTop: 8, backgroundColor: colors.accent.primary },
  point: { flex: 1, color: colors.text.secondary, fontSize: 14.5, lineHeight: 22 },
  button: { minHeight: 50, borderRadius: 15, marginTop: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accent.primary },
  buttonText: { color: colors.bg.base, fontSize: 15, fontWeight: '900' },
}));
