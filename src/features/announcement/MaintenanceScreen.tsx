import React from 'react';
import { Animated, BackHandler, Easing, ScrollView, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '@/theme/colors';
import type { AppAnnouncement } from './types';
import { themedStyles } from '../../theme/themed';

type Props = { announcement: AppAnnouncement; isRetrying: boolean; onRetry: () => void };

function backIn(endsAt: string | null, now: number): string | null {
  if (!endsAt) return null;
  const ms = new Date(endsAt).getTime() - now;
  if (Number.isNaN(ms)) return null;
  if (ms <= 60_000) return 'Any moment now';
  const min = Math.round(ms / 60_000);
  if (min < 60) return `About ${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h < 24) return m ? `About ${h} h ${m} min` : `About ${h} h`;
  return `Around ${new Date(endsAt).toLocaleDateString([], { day: 'numeric', month: 'short' })}`;
}

function Pulse({ delay }: { delay: number }) {
  const v = React.useRef(new Animated.Value(0)).current;
  React.useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(v, { toValue: 1, duration: 2600, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [v, delay]);
  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.pulse, { opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.5, 0] }), transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.62, 1.35] }) }] }]}
    />
  );
}

export function MaintenanceScreen({ announcement, isRetrying, onRetry }: Props) {
  const { width } = useWindowDimensions();
  const [now, setNow] = React.useState(Date.now());

  React.useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => sub.remove();
  }, []);
  React.useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);

  const eta = backIn(announcement.endsAt, now);
  const contentWidth = Math.min(Math.max(width - 40, 0), 460);

  return (
    <View style={styles.screen}>
      <View pointerEvents="none" style={styles.glow} />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false} bounces={false}>
        <View style={[styles.content, { width: contentWidth }]}>
          <View style={styles.brandRow}>
            <Image source={require('../../../assets/icon.png')} style={styles.logo} contentFit="cover" />
            <Text style={styles.brand}>LAURA<Text style={styles.brandAccent}>TV</Text></Text>
          </View>

          <View style={styles.art}>
            <Pulse delay={0} />
            <Pulse delay={1300} />
            <View style={styles.core}>
              <Ionicons name="moon-outline" size={34} color={colors.accent.primary} />
            </View>
          </View>

          <Text style={styles.eyebrow}>BACK SHORTLY</Text>
          <Text style={styles.title}>{announcement.title}</Text>
          <Text style={styles.message}>{announcement.message}</Text>

          <View style={styles.card}>
            <View style={styles.cardRow}>
              <View style={styles.cardIcon}><Ionicons name="time-outline" size={18} color={colors.accent.primary} /></View>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardLabel}>{eta ? 'EXPECTED BACK IN' : 'STATUS'}</Text>
                <Text style={styles.cardValue}>{eta ?? 'Working on it'}</Text>
              </View>
            </View>
            <View style={styles.rule} />
            <View style={styles.cardRow}>
              <View style={styles.cardIcon}><Ionicons name="bookmark-outline" size={18} color={colors.accent.primary} /></View>
              <Text style={styles.cardNote}>Your list and settings are safe. LauraTV checks again by itself and opens as soon as we are back.</Text>
            </View>
          </View>

          <TouchableOpacity accessibilityRole="button" accessibilityLabel="Check again" activeOpacity={0.85} disabled={isRetrying} onPress={onRetry} style={[styles.button, isRetrying && { opacity: 0.6 }]}>
            <Ionicons name={isRetrying ? 'sync-outline' : 'refresh-outline'} size={18} color={colors.bg.base} />
            <Text style={styles.buttonText}>{isRetrying ? 'Checking…' : 'Check again'}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = themedStyles(() => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg.base, overflow: 'hidden' },
  glow: { position: 'absolute', top: -200, alignSelf: 'center', width: 420, height: 420, borderRadius: 210, backgroundColor: colors.accent.glow },
  scroll: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 36 },
  content: { alignItems: 'center' },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10, alignSelf: 'flex-start', marginBottom: 30 },
  logo: { width: 36, height: 36, borderRadius: 10 },
  brand: { color: colors.text.primary, fontSize: 15, fontWeight: '900', letterSpacing: 1.2 },
  brandAccent: { color: colors.brand.red },
  art: { width: 168, height: 168, alignItems: 'center', justifyContent: 'center', marginBottom: 22 },
  pulse: { position: 'absolute', width: 168, height: 168, borderRadius: 84, borderWidth: 1.5, borderColor: colors.accent.primary },
  core: { width: 84, height: 84, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg.raised, borderWidth: 1, borderColor: colors.accent.border },
  eyebrow: { color: colors.accent.primary, fontSize: 10, fontWeight: '900', letterSpacing: 2.2, marginBottom: 10 },
  title: { color: colors.text.primary, fontSize: 29, lineHeight: 35, fontWeight: '800', letterSpacing: -0.8, textAlign: 'center' },
  message: { marginTop: 12, color: colors.text.secondary, fontSize: 14.5, lineHeight: 22, textAlign: 'center' },
  card: { width: '100%', marginTop: 26, padding: 16, borderRadius: 20, backgroundColor: colors.bg.card, borderWidth: 1, borderColor: colors.border.subtle },
  cardRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  cardIcon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accent.muted },
  cardLabel: { color: colors.text.faint, fontSize: 9, fontWeight: '800', letterSpacing: 1.3 },
  cardValue: { color: colors.text.primary, fontSize: 17, fontWeight: '800', marginTop: 3 },
  cardNote: { flex: 1, color: colors.text.secondary, fontSize: 12, lineHeight: 18 },
  rule: { height: 1, backgroundColor: colors.border.subtle, marginVertical: 14 },
  button: { width: '100%', minHeight: 54, marginTop: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9, borderRadius: 16, backgroundColor: colors.accent.primary },
  buttonText: { color: colors.bg.base, fontSize: 15, fontWeight: '900' },
}));
