import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { themedStyles } from '../../theme/themed';

type Props = {
  serverName: string;
  onRetry: () => void;
  /** Omit when there is no other server to offer (anime only has Helios). */
  onTryAnother?: () => void;
  nextServerName?: string;
  /** Technical cause (HTTP code, load error) shown small, so a failure can be reported. */
  reason?: string;
  offline?: boolean;
};

/** Shown in place of the player when the server fails to load. Nothing switches automatically. */
export function PlayerErrorState({ serverName, onRetry, onTryAnother, nextServerName, reason, offline }: Props) {
  return (
    <View style={styles.wrap}>
      <Ionicons name="cloud-offline-outline" size={34} color={colors.accent.primary} />
      <Text style={styles.title}>{serverName} didn't load</Text>
      <Text style={styles.sub}>
        {offline
          ? "You're offline, so no server will load. Reconnect, then retry."
          : 'This server is not responding right now. Retry it, or switch to another server.'}
      </Text>
      {reason && !offline ? <Text style={styles.reason}>{serverName}: {reason}</Text> : null}
      <View style={styles.actions}>
        <TouchableOpacity style={styles.primary} onPress={onRetry} activeOpacity={0.8} accessibilityRole="button">
          <Ionicons name="refresh" size={14} color={colors.bg.base} />
          <Text style={styles.primaryText}>Retry</Text>
        </TouchableOpacity>
        {onTryAnother ? (
          <TouchableOpacity style={styles.secondary} onPress={onTryAnother} activeOpacity={0.8} accessibilityRole="button">
            <Text style={styles.secondaryText}>{nextServerName ? `Try ${nextServerName}` : 'Try another server'}</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
}

const styles = themedStyles(() => StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20, backgroundColor: colors.bg.card, gap: 6 },
  title: { fontSize: 15, fontWeight: '800', color: colors.text.primary, marginTop: 4 },
  sub: { fontSize: 11.5, color: colors.text.secondary, textAlign: 'center', maxWidth: 260 },
  reason: { fontSize: 10.5, color: colors.text.faint, marginTop: 2 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 12 },
  primary: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 16, paddingVertical: 9, borderRadius: 999, backgroundColor: colors.accent.primary,
  },
  primaryText: { fontSize: 12, fontWeight: '800', color: colors.bg.base },
  secondary: {
    paddingHorizontal: 16, paddingVertical: 9, borderRadius: 999,
    backgroundColor: colors.bg.surface, borderWidth: 1, borderColor: colors.border.medium,
  },
  secondaryText: { fontSize: 12, fontWeight: '700', color: colors.text.primary },
}));
