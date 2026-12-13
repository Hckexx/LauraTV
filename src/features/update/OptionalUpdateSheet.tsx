import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '@/theme/colors';
import { themedStyles } from '../../theme/themed';
import type { AppRelease } from './types';
import { openUpdateLink } from './update-service';
import { dismissUpdateCode, getDismissedUpdateCode } from './update-storage';

type Props = { release: AppRelease };

/** A dismissible "update available" prompt, shown once per release when the update is not mandatory. */
export function OptionalUpdateSheet({ release }: Props) {
  const { width, height } = useWindowDimensions();
  const [visible, setVisible] = React.useState(false);

  React.useEffect(() => {
    let alive = true;
    void getDismissedUpdateCode().then((code) => {
      if (alive && code < release.versionCode) setVisible(true);
    });
    return () => { alive = false; };
  }, [release.versionCode]);

  const later = React.useCallback(() => {
    setVisible(false);
    void dismissUpdateCode(release.versionCode);
  }, [release.versionCode]);

  const update = React.useCallback(() => {
    void openUpdateLink(release);
  }, [release]);

  const notes = release.releaseNotes?.trim();
  const cardWidth = Math.min(Math.max(width - 32, 0), 480);

  return (
    <Modal transparent visible={visible} animationType="slide" statusBarTranslucent onRequestClose={later}>
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={later} accessibilityLabel="Close" />
        <View style={[styles.card, { width: cardWidth, maxHeight: height * 0.8 }]}>
          <View style={styles.handle} />
          <View style={styles.head}>
            <View style={styles.icon}><Ionicons name="arrow-down-circle-outline" size={26} color={colors.accent.primary} /></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.eyebrow}>UPDATE AVAILABLE</Text>
              <Text style={styles.title}>LauraTV v{release.versionName}</Text>
            </View>
          </View>
          <Text style={styles.lead}>A newer version is ready. You can keep watching and update whenever suits you.</Text>
          {notes ? (
            <ScrollView style={styles.notes} contentContainerStyle={{ padding: 14 }} showsVerticalScrollIndicator={false}>
              <Text style={styles.notesLabel}>WHAT&apos;S NEW</Text>
              <Text style={styles.notesText}>{notes}</Text>
            </ScrollView>
          ) : null}
          <TouchableOpacity accessibilityRole="button" activeOpacity={0.85} onPress={update} style={styles.primary}>
            <Ionicons name="download-outline" size={18} color={colors.bg.base} />
            <Text style={styles.primaryText}>Update now</Text>
          </TouchableOpacity>
          <TouchableOpacity accessibilityRole="button" activeOpacity={0.7} onPress={later} style={styles.secondary}>
            <Text style={styles.secondaryText}>Maybe later</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = themedStyles(() => StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.66)' },
  card: { backgroundColor: colors.bg.card, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 20, paddingTop: 10, paddingBottom: 26, borderWidth: 1, borderBottomWidth: 0, borderColor: colors.border.medium },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border.medium, marginBottom: 16 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  icon: { width: 52, height: 52, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accent.muted, borderWidth: 1, borderColor: colors.accent.border },
  eyebrow: { color: colors.accent.primary, fontSize: 10, fontWeight: '900', letterSpacing: 1.6 },
  title: { color: colors.text.primary, fontSize: 22, fontWeight: '800', letterSpacing: -0.5, marginTop: 3 },
  lead: { color: colors.text.secondary, fontSize: 14, lineHeight: 21, marginTop: 16 },
  notes: { marginTop: 16, maxHeight: 180, borderRadius: 16, backgroundColor: colors.bg.surface, borderWidth: 1, borderColor: colors.border.subtle },
  notesLabel: { color: colors.text.faint, fontSize: 9, fontWeight: '800', letterSpacing: 1.3, marginBottom: 8 },
  notesText: { color: colors.text.secondary, fontSize: 13, lineHeight: 20 },
  primary: { minHeight: 52, borderRadius: 16, marginTop: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9, backgroundColor: colors.accent.primary },
  primaryText: { color: colors.bg.base, fontSize: 15, fontWeight: '900' },
  secondary: { minHeight: 46, alignItems: 'center', justifyContent: 'center', marginTop: 6 },
  secondaryText: { color: colors.text.secondary, fontSize: 14, fontWeight: '700' },
}));
