import React, { useState } from 'react';
import { ActivityIndicator, Share, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { themedStyles } from '../../theme/themed';
import { startHealth } from '../player/shared-health';
import {
  cleanSyncCode,
  createSyncCode,
  formatSyncCode,
  joinSyncCode,
  leaveSync,
  startSync,
  syncNow,
  useSync,
} from './sync-service';

/** Starts background syncing once. Render it near the root. */
export function SyncStarter(): null {
  React.useEffect(() => {
    const stopSync = startSync();
    const stopHealth = startHealth();
    return () => {
      stopSync();
      stopHealth();
    };
  }, []);
  return null;
}

const ago = (t: number | null) => {
  if (!t) return 'not yet';
  const s = Math.max(0, Math.round((Date.now() - t) / 1000));
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  return `${Math.floor(s / 3600)} h ago`;
};

/** "Sync your lists": link phone, TV and website with a 12-character code. No account. */
export function SyncCard() {
  const sync = useSync();
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError('');
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.intro}>
        <View style={[styles.icon, { backgroundColor: colors.accent.muted }]}>
          <Ionicons name="sync-outline" size={19} color={colors.accent.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Continue watching, everywhere</Text>
          <Text style={styles.sub}>Link your phone, TV and the website with a code. No account needed.</Text>
        </View>
      </View>

      {sync.code ? (
        <>
          <Text style={styles.label}>YOUR SYNC CODE</Text>
          <Text selectable style={styles.code}>{formatSyncCode(sync.code)}</Text>
          <Text style={styles.status}>
            {sync.status === 'syncing' ? 'Syncing…' : sync.status === 'error' ? sync.message : `Last synced ${ago(sync.lastSyncAt)}`}
          </Text>
          <View style={styles.row}>
            <TouchableOpacity style={styles.btn} disabled={busy} onPress={() => void run(syncNow)}>
              <Text style={styles.btnText}>Sync now</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.btn} onPress={() => void Share.share({ message: `My LauraTV sync code: ${formatSyncCode(sync.code!)}` })}>
              <Text style={styles.btnText}>Share code</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.btn, styles.btnQuiet]} disabled={busy} onPress={() => void run(leaveSync)}>
              <Text style={styles.btnQuietText}>Stop</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.hint}>Enter this code on your other devices. Anyone with the code can see your list, so keep it to yourself.</Text>
        </>
      ) : (
        <>
          <TouchableOpacity style={[styles.btn, styles.btnPrimary]} disabled={busy} onPress={() => void run(createSyncCode)}>
            {busy ? <ActivityIndicator color={colors.bg.base} /> : <Text style={styles.btnPrimaryText}>Create a sync code</Text>}
          </TouchableOpacity>
          <Text style={styles.or}>or enter a code from another device</Text>
          <View style={styles.row}>
            <TextInput
              value={input}
              onChangeText={(t) => setInput(cleanSyncCode(t).slice(0, 12))}
              placeholder="XXXX-XXXX-XXXX"
              placeholderTextColor={colors.text.faint}
              autoCapitalize="characters"
              autoCorrect={false}
              style={styles.input}
            />
            <TouchableOpacity style={styles.btn} disabled={busy || input.length < 12} onPress={() => void run(() => joinSyncCode(input))}>
              <Text style={styles.btnText}>Link</Text>
            </TouchableOpacity>
          </View>
        </>
      )}
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = themedStyles(() => StyleSheet.create({
  card: { padding: 15, borderRadius: 20, backgroundColor: colors.bg.card, borderWidth: 1, borderColor: colors.border.subtle, marginBottom: 28 },
  intro: { flexDirection: 'row', alignItems: 'center', gap: 11, marginBottom: 14 },
  icon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  title: { color: colors.text.primary, fontSize: 14, fontWeight: '800' },
  sub: { color: colors.text.secondary, fontSize: 11, marginTop: 3, lineHeight: 16 },
  label: { color: colors.accent.primary, fontSize: 9, fontWeight: '800', letterSpacing: 1.6, marginBottom: 6 },
  code: { color: colors.text.primary, fontSize: 24, fontWeight: '800', letterSpacing: 2, marginBottom: 6 },
  status: { color: colors.text.faint, fontSize: 11, marginBottom: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  btn: { minHeight: 42, paddingHorizontal: 16, borderRadius: 14, backgroundColor: colors.bg.surface, borderWidth: 1, borderColor: colors.border.medium, alignItems: 'center', justifyContent: 'center' },
  btnText: { color: colors.text.primary, fontSize: 13, fontWeight: '700' },
  btnPrimary: { backgroundColor: colors.accent.primary, borderColor: colors.accent.primary },
  btnPrimaryText: { color: colors.bg.base, fontSize: 14, fontWeight: '800' },
  btnQuiet: { backgroundColor: 'transparent' },
  btnQuietText: { color: colors.text.faint, fontSize: 13, fontWeight: '700' },
  or: { color: colors.text.faint, fontSize: 11, marginVertical: 12, textAlign: 'center' },
  input: { flex: 1, minHeight: 42, paddingHorizontal: 14, borderRadius: 14, backgroundColor: colors.bg.surface, borderWidth: 1, borderColor: colors.border.subtle, color: colors.text.primary, fontSize: 15, fontWeight: '700', letterSpacing: 1.5 },
  hint: { color: colors.text.faint, fontSize: 10.5, lineHeight: 15, marginTop: 12 },
  error: { color: colors.status.danger, fontSize: 12, marginTop: 10 },
}));
