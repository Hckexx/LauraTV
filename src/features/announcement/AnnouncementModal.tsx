import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '@/theme/colors';
import type { AppAnnouncement, AnnouncementType } from './types';
import { themedStyles } from '../../theme/themed';

type Props = { announcement: AppAnnouncement; visible: boolean; onDismiss: () => void };

const META: Record<AnnouncementType, { label: string; icon: keyof typeof Ionicons.glyphMap; button: string }> = {
  warning: { label: 'HEADS UP', icon: 'alert-circle-outline', button: 'Understood' },
  maintenance: { label: 'MAINTENANCE', icon: 'construct-outline', button: 'Understood' },
  info: { label: 'FROM LAURA', icon: 'megaphone-outline', button: 'Got it' },
};

export function AnnouncementModal({ announcement, visible, onDismiss }: Props) {
  const { width, height } = useWindowDimensions();
  const cardWidth = Math.min(Math.max(width - 36, 0), 440);
  const meta = META[announcement.type] ?? META.info;
  const tone = announcement.type === 'info' ? colors.accent.primary : colors.status.warning;

  return (
    <Modal transparent visible={visible} animationType="fade" statusBarTranslucent onRequestClose={onDismiss}>
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onDismiss} accessibilityLabel="Close notice" />
        <View style={[styles.card, { width: cardWidth, maxHeight: height * 0.76, borderColor: `${tone}40` }]}>
          <View style={styles.head}>
            <View style={[styles.icon, { backgroundColor: `${tone}1f`, borderColor: `${tone}45` }]}>
              <Ionicons name={meta.icon} size={22} color={tone} />
            </View>
            <Text style={[styles.label, { color: tone }]}>{meta.label}</Text>
            <TouchableOpacity onPress={onDismiss} style={styles.close} accessibilityRole="button" accessibilityLabel="Close notice" hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Ionicons name="close" size={18} color={colors.text.secondary} />
            </TouchableOpacity>
          </View>

          <Text style={styles.title}>{announcement.title}</Text>
          <ScrollView style={styles.body} showsVerticalScrollIndicator={false} bounces={false}>
            <Text style={styles.message}>{announcement.message}</Text>
          </ScrollView>

          <TouchableOpacity accessibilityRole="button" accessibilityLabel="Dismiss" activeOpacity={0.85} onPress={onDismiss} style={[styles.button, { backgroundColor: tone }]}>
            <Text style={styles.buttonText}>{meta.button}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = themedStyles(() => StyleSheet.create({
  overlay: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18, backgroundColor: 'rgba(0,0,0,0.72)' },
  card: { padding: 20, borderRadius: 26, backgroundColor: colors.bg.card, borderWidth: 1, elevation: 24 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 18 },
  icon: { width: 44, height: 44, borderRadius: 15, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  label: { flex: 1, fontSize: 11, fontWeight: '900', letterSpacing: 1.8 },
  close: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg.surface },
  title: { color: colors.text.primary, fontSize: 23, lineHeight: 29, fontWeight: '800', letterSpacing: -0.5 },
  body: { marginTop: 10, flexShrink: 1 },
  message: { color: colors.text.secondary, fontSize: 14.5, lineHeight: 22 },
  button: { minHeight: 50, borderRadius: 15, marginTop: 20, alignItems: 'center', justifyContent: 'center' },
  buttonText: { color: colors.bg.base, fontSize: 15, fontWeight: '900' },
}));
