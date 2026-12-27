import React, { useEffect, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { Image } from 'expo-image';
import { Header } from '../src/components/common/Header';
import { colors } from '../src/theme/colors';
import {
  applyThemePreset,
  getActiveThemePreset,
  loadThemePreset,
  saveThemePreset,
  THEME_PRESETS,
  type ThemePreset,
} from '../src/theme/preferences';
import { getDisplayName, MAX_NAME_LENGTH, saveDisplayName } from '../src/features/profile/display-name';
import { themedStyles } from '../src/theme/themed';
import { setAdblockEnabled, useAdblockEnabled } from '../src/features/player/adblock-pref';
import { SyncCard } from '../src/features/sync/SyncCard';
import { setAutoSwitch, useAutoSwitch } from '../src/features/player/shared-health';
import { setPreviewOn, usePreviewPrefs } from '../src/features/preview/preview-prefs';

const themes: ThemePreset[] = ['amber', 'crimson', 'ocean'];

function SectionHeading({ title, detail }: { title: string; detail?: string }) {
  return (
    <View style={styles.sectionHeading}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {detail ? <Text style={styles.sectionDetail}>{detail}</Text> : null}
    </View>
  );
}

export default function ProfileScreen() {
  const adblockOn = useAdblockEnabled();
  const autoSwitchOn = useAutoSwitch();
  const preview = usePreviewPrefs();
  const router = useRouter();
  const [activeTheme, setActiveTheme] = useState<ThemePreset>(getActiveThemePreset());
  const [themeSaving, setThemeSaving] = useState(false);
  const [name, setName] = useState('');
  const [nameSaved, setNameSaved] = useState(false);

  useEffect(() => {
    let alive = true;
    void getDisplayName().then(saved => { if (alive) setName(saved); });
    return () => { alive = false; };
  }, []);

  const commitName = async () => {
    await saveDisplayName(name);
    setNameSaved(true);
    setTimeout(() => setNameSaved(false), 1600);
  };

  useEffect(() => {
    let alive = true;
    loadThemePreset().then(preset => {
      if (alive) setActiveTheme(preset);
    });
    return () => { alive = false; };
  }, []);

  const chooseTheme = async (preset: ThemePreset) => {
    if (themeSaving || preset === activeTheme) return;
    setThemeSaving(true);
    applyThemePreset(preset);
    setActiveTheme(preset);
    await saveThemePreset(preset);
    setThemeSaving(false);
  };

  const version = Constants.expoConfig?.version ?? '1.15.0';

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <Header showBack />
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.contentWrapper}>
          <View style={styles.hero}>
            <View style={styles.heroTop}>
              <View style={styles.brandMark}>
                <Image source={require('../assets/icon.png')} style={styles.logo} contentFit="cover" />
              </View>
              <View style={styles.heroCopy}>
                <Text style={styles.metaBadge}>YOUR SPACE</Text>
                <Text style={styles.screenTitle}>The Lounge</Text>
                <Text style={styles.screenSubtitle}>Make Laura feel a little more yours.</Text>
              </View>
              <View style={styles.liveBadge}>
                <View style={styles.liveDot} />
                <Text style={styles.liveText}>LOCAL</Text>
              </View>
            </View>
            <View style={styles.heroRule} />
            <View style={styles.statRow}>
              <View style={styles.stat}>
                <Text style={styles.statValue}>Private</Text>
                <Text style={styles.statLabel}>BY DESIGN</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.stat}>
                <Text style={styles.statValue}>Ad-free</Text>
                <Text style={styles.statLabel}>EXPERIENCE</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.stat}>
                <Text style={styles.statValue}>v{version}</Text>
                <Text style={styles.statLabel}>INSTALLED</Text>
              </View>
            </View>
          </View>

          <SectionHeading title="Sync" detail="Keep Continue Watching and My List the same on every device." />
          <SyncCard />

          <SectionHeading title="Your name" detail="Used as your default in watch-together rooms." />
          <View style={styles.nameCard}>
            <View style={styles.nameRow}>
              <View style={[styles.smallIcon, { backgroundColor: colors.accent.muted }]}>
                <Ionicons name="person-outline" size={19} color={colors.accent.primary} />
              </View>
              <TextInput
                value={name}
                onChangeText={setName}
                onBlur={commitName}
                onSubmitEditing={commitName}
                placeholder="What should friends call you?"
                placeholderTextColor={colors.text.faint}
                maxLength={MAX_NAME_LENGTH}
                returnKeyType="done"
                autoCorrect={false}
                style={styles.nameInput}
              />
              {nameSaved ? <Ionicons name="checkmark-circle" size={20} color={colors.status.success} /> : null}
            </View>
          </View>

          <SectionHeading title="Appearance" detail="A little mood, one tap away." />
          <View style={styles.themeCard}>
            <View style={styles.cardIntro}>
              <View style={[styles.smallIcon, { backgroundColor: colors.accent.muted }]}>
                <Ionicons name="color-palette-outline" size={19} color={colors.accent.primary} />
              </View>
              <View style={styles.cardIntroCopy}>
                <Text style={styles.cardTitle}>Accent theme</Text>
                <Text style={styles.cardSubtitle}>Choose your Laura signature</Text>
              </View>
              <Ionicons name="sparkles-outline" size={17} color={colors.text.faint} />
            </View>
            <View style={styles.themeOptions}>
              {themes.map(preset => {
                const item = THEME_PRESETS[preset];
                const selected = activeTheme === preset;
                return (
                  <TouchableOpacity
                    key={preset}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    accessibilityLabel={`${item.label} theme`}
                    activeOpacity={0.82}
                    onPress={() => chooseTheme(preset)}
                    style={[
                      styles.themeOption,
                      selected && { borderColor: item.accent, backgroundColor: item.muted },
                    ]}
                  >
                    <View style={[styles.themeSwatch, { backgroundColor: item.background, borderColor: item.border }]}>
                      <View style={[styles.swatchOrb, { backgroundColor: item.accent }]} />
                      <View style={[styles.swatchLine, { backgroundColor: item.accent }]} />
                      <View style={styles.swatchLineMuted} />
                    </View>
                    <View style={styles.themeOptionFooter}>
                      <Text style={[styles.themeName, selected && { color: item.accent }]}>{item.label}</Text>
                      <View style={[styles.radio, selected && { borderColor: item.accent }]}>
                        {selected ? <View style={[styles.radioInner, { backgroundColor: item.accent }]} /> : null}
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
            <Text style={styles.themeHint}>
              Applies everywhere straight away and is saved on this device.
            </Text>
          </View>

          <SectionHeading title="Your Laura" detail="Shortcuts and app information." />
          <View style={styles.menuCard}>
            <View style={styles.menuRow}>
              <View style={styles.menuIcon}><Ionicons name="shield-checkmark-outline" size={19} color={colors.accent.primary} /></View>
              <View style={styles.menuCopy}>
                <Text style={styles.menuText}>Block ads in players</Text>
                <Text style={styles.menuSubtext}>Hides pop-ups and click traps. Turn off if a server misbehaves.</Text>
              </View>
              <Switch
                value={adblockOn}
                onValueChange={(v) => { void setAdblockEnabled(v); }}
                trackColor={{ false: 'rgba(255,255,255,0.14)', true: colors.accent.muted }}
                thumbColor={adblockOn ? colors.accent.primary : '#9aa0aa'}
              />
            </View>
            <View style={styles.menuDivider} />
            <View style={styles.menuRow}>
              <View style={styles.menuIcon}><Ionicons name="swap-horizontal-outline" size={19} color={colors.accent.primary} /></View>
              <View style={styles.menuCopy}>
                <Text style={styles.menuText}>Switch servers automatically</Text>
                <Text style={styles.menuSubtext}>If a server fails to load, try the next one</Text>
              </View>
              <Switch
                value={autoSwitchOn}
                onValueChange={(v) => { void setAutoSwitch(v); }}
                trackColor={{ false: 'rgba(255,255,255,0.14)', true: colors.accent.muted }}
                thumbColor={autoSwitchOn ? colors.accent.primary : '#9aa0aa'}
              />
            </View>
            <View style={styles.menuDivider} />
            <View style={styles.menuRow}>
              <View style={styles.menuIcon}><Ionicons name="play-circle-outline" size={19} color={colors.accent.primary} /></View>
              <View style={styles.menuCopy}>
                <Text style={styles.menuText}>Autoplay trailers</Text>
                <Text style={styles.menuSubtext}>A quiet trailer behind movie and series pages. Turn off to save data.</Text>
              </View>
              <Switch
                value={preview.on}
                onValueChange={(v) => setPreviewOn(v)}
                trackColor={{ false: 'rgba(255,255,255,0.14)', true: colors.accent.muted }}
                thumbColor={preview.on ? colors.accent.primary : '#9aa0aa'}
              />
            </View>
            <View style={styles.menuDivider} />
            <TouchableOpacity style={styles.menuRow} onPress={() => router.push('/watchlist')} activeOpacity={0.76}>
              <View style={styles.menuIcon}><Ionicons name="bookmark-outline" size={19} color={colors.accent.primary} /></View>
              <View style={styles.menuCopy}>
                <Text style={styles.menuText}>My List</Text>
                <Text style={styles.menuSubtext}>Your saved movies and shows</Text>
              </View>
              <Ionicons name="chevron-forward" size={17} color={colors.text.faint} />
            </TouchableOpacity>
            <View style={styles.menuDivider} />
            <TouchableOpacity style={styles.menuRow} onPress={() => router.push('/(tabs)/cowatch')} activeOpacity={0.76}>
              <View style={styles.menuIcon}><Ionicons name="people-outline" size={19} color={colors.accent.primary} /></View>
              <View style={styles.menuCopy}>
                <Text style={styles.menuText}>Watch Together</Text>
                <Text style={styles.menuSubtext}>Meet in your private room</Text>
              </View>
              <Ionicons name="chevron-forward" size={17} color={colors.text.faint} />
            </TouchableOpacity>
            <View style={styles.menuDivider} />
            <TouchableOpacity style={styles.menuRow} onPress={() => router.push('/inbox')} activeOpacity={0.76}>
              <View style={styles.menuIcon}><Ionicons name="notifications-outline" size={19} color={colors.accent.primary} /></View>
              <View style={styles.menuCopy}>
                <Text style={styles.menuText}>Announcements</Text>
                <Text style={styles.menuSubtext}>Updates, notices and service status</Text>
              </View>
              <Ionicons name="chevron-forward" size={17} color={colors.text.faint} />
            </TouchableOpacity>
            <View style={styles.menuDivider} />
            <TouchableOpacity style={styles.menuRow} onPress={() => router.push('/copyright')} activeOpacity={0.76}>
              <View style={styles.menuIcon}><Ionicons name="document-text-outline" size={19} color={colors.accent.primary} /></View>
              <View style={styles.menuCopy}>
                <Text style={styles.menuText}>Copyright & content policy</Text>
                <Text style={styles.menuSubtext}>How Laura handles content sources</Text>
              </View>
              <Ionicons name="chevron-forward" size={17} color={colors.text.faint} />
            </TouchableOpacity>
          </View>

          <View style={styles.privacyCard}>
            <View style={styles.privacyHeading}>
              <Ionicons name="shield-checkmark-outline" size={19} color={colors.status.success} />
              <Text style={styles.privacyTitle}>Privacy by design</Text>
            </View>
            <Text style={styles.privacyBody}>
              LauraTV has no public account directory. Watch-together rooms use private room codes, and chat and call data are designed to be ephemeral. Network requests still go to the services needed to run the app.
            </Text>
          </View>

          <View style={styles.footer}>
            <View style={styles.footerLogoRow}>
              <Image source={require('../assets/icon.png')} style={styles.footerLogo} contentFit="cover" />
              <Text style={styles.footerBrand}>LAURA<Text style={styles.footerBrandAccent}>TV</Text></Text>
            </View>
            <Text style={styles.footerText}>Private Cinematic Lounge</Text>
            <Text style={styles.footerVersion}>VERSION {version}  ·  MADE FOR THE NIGHT OWLS</Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = themedStyles(() => StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.bg.base },
  container: { flex: 1 },
  contentContainer: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 120 },
  contentWrapper: { maxWidth: 800, width: '100%', alignSelf: 'center' },
  hero: {
    padding: 18,
    borderRadius: 22,
    backgroundColor: colors.bg.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    marginBottom: 28,
  },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  brandMark: {
    width: 58, height: 58, borderRadius: 17, overflow: 'hidden',
    borderWidth: 1, borderColor: colors.border.medium,
  },
  logo: { width: '100%', height: '100%' },
  heroCopy: { flex: 1 },
  metaBadge: { color: colors.accent.primary, fontSize: 9, fontWeight: '800', letterSpacing: 1.8, marginBottom: 5 },
  screenTitle: { color: colors.text.primary, fontSize: 25, lineHeight: 30, fontWeight: '800', letterSpacing: -0.7 },
  screenSubtitle: { color: colors.text.secondary, fontSize: 12, lineHeight: 17, marginTop: 3 },
  liveBadge: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 8, paddingVertical: 5, borderRadius: 99, backgroundColor: 'rgba(16,185,129,0.1)', borderWidth: 1, borderColor: 'rgba(16,185,129,0.2)' },
  liveDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: colors.status.success },
  liveText: { color: colors.status.success, fontSize: 8, fontWeight: '800', letterSpacing: 0.8 },
  heroRule: { height: 1, backgroundColor: colors.border.subtle, marginTop: 18, marginBottom: 14 },
  statRow: { flexDirection: 'row', alignItems: 'center' },
  stat: { flex: 1, alignItems: 'center', gap: 4 },
  statValue: { color: colors.text.primary, fontSize: 13, fontWeight: '700' },
  statLabel: { color: colors.text.faint, fontSize: 8, fontWeight: '800', letterSpacing: 1 },
  statDivider: { width: 1, height: 25, backgroundColor: colors.border.subtle },
  sectionHeading: { marginBottom: 12, marginTop: 2 },
  sectionTitle: { color: colors.text.primary, fontSize: 17, fontWeight: '800', letterSpacing: -0.25 },
  sectionDetail: { color: colors.text.faint, fontSize: 12, marginTop: 4 },
  nameCard: { padding: 12, borderRadius: 20, backgroundColor: colors.bg.card, borderWidth: 1, borderColor: colors.border.subtle, marginBottom: 28 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  nameInput: { flex: 1, minHeight: 44, color: colors.text.primary, fontSize: 15, fontWeight: '600', paddingVertical: 8 },
  themeCard: { padding: 15, borderRadius: 20, backgroundColor: colors.bg.card, borderWidth: 1, borderColor: colors.border.subtle, marginBottom: 28 },
  cardIntro: { flexDirection: 'row', alignItems: 'center', gap: 11, marginBottom: 16 },
  smallIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  cardIntroCopy: { flex: 1 },
  cardTitle: { color: colors.text.primary, fontSize: 14, fontWeight: '800' },
  cardSubtitle: { color: colors.text.secondary, fontSize: 11, marginTop: 3 },
  themeOptions: { flexDirection: 'row', gap: 9 },
  themeOption: { flex: 1, minWidth: 0, padding: 7, borderRadius: 15, borderWidth: 1, borderColor: colors.border.subtle, backgroundColor: colors.bg.surface },
  themeSwatch: { height: 67, borderRadius: 10, borderWidth: 1, overflow: 'hidden', padding: 9, justifyContent: 'flex-end', gap: 5 },
  swatchOrb: { position: 'absolute', width: 36, height: 36, borderRadius: 18, top: 9, right: 8, opacity: 0.85 },
  swatchLine: { width: '62%', height: 4, borderRadius: 4 },
  swatchLineMuted: { width: '82%', height: 3, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.22)' },
  themeOptionFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 3, paddingTop: 9, paddingHorizontal: 2 },
  themeName: { color: colors.text.secondary, fontSize: 10, fontWeight: '700', flexShrink: 1 },
  radio: { width: 14, height: 14, borderRadius: 7, borderWidth: 1.5, borderColor: colors.text.faint, alignItems: 'center', justifyContent: 'center' },
  radioInner: { width: 6, height: 6, borderRadius: 3 },
  themeHint: { color: colors.text.faint, fontSize: 10, lineHeight: 15, marginTop: 12 },
  menuCard: { borderRadius: 20, backgroundColor: colors.bg.card, borderWidth: 1, borderColor: colors.border.subtle, paddingHorizontal: 14, marginBottom: 18 },
  menuRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 },
  menuIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: colors.bg.surface, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border.subtle },
  menuCopy: { flex: 1 },
  menuText: { color: colors.text.primary, fontSize: 13, fontWeight: '700' },
  menuSubtext: { color: colors.text.faint, fontSize: 11, marginTop: 3 },
  menuDivider: { height: 1, backgroundColor: colors.border.subtle, marginLeft: 50 },
  privacyCard: { borderRadius: 18, borderWidth: 1, borderColor: 'rgba(16,185,129,0.18)', backgroundColor: 'rgba(16,185,129,0.045)', padding: 15 },
  privacyHeading: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 9 },
  privacyTitle: { color: colors.text.primary, fontSize: 13, fontWeight: '800' },
  privacyBody: { color: colors.text.secondary, fontSize: 11, lineHeight: 17 },
  footer: { alignItems: 'center', paddingTop: 26, paddingBottom: 8 },
  footerLogoRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  footerLogo: { width: 19, height: 19, borderRadius: 5 },
  footerBrand: { color: colors.text.primary, fontSize: 12, fontWeight: '900', letterSpacing: 1.1 },
  footerBrandAccent: { color: colors.brand.red },
  footerText: { color: colors.text.faint, fontSize: 10, marginTop: 5 },
  footerVersion: { color: colors.text.faint, fontSize: 8, fontWeight: '700', letterSpacing: 1, marginTop: 12 },
}));
