import React, { useEffect, useState } from 'react';
import { ColorValue, Platform, StyleSheet, View } from 'react-native';
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '../../src/components/common/Icon';
import { colors } from '../../src/theme/colors';
import { haptic } from '../../src/utils/haptics';
import { loadThemePreset, subscribeThemeChanges } from '../../src/theme/preferences';
import { themedStyles } from '../../src/theme/themed';

// expo-blur is optional: with it the dock is frosted glass, without it the dock is just translucent.
// Install with: npx expo install expo-blur
let BlurViewImpl: React.ComponentType<any> | null = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  BlurViewImpl = require('expo-blur').BlurView ?? null;
} catch {
  BlurViewImpl = null;
}

function DockBackground() {
  return (
    <View pointerEvents="none" style={tabStyles.dockBackground}>
      {BlurViewImpl ? (
        <BlurViewImpl
          intensity={Platform.OS === 'android' ? 55 : 45}
          tint="dark"
          experimentalBlurMethod="dimezisBlurView"
          style={StyleSheet.absoluteFill}
        />
      ) : null}
      <View style={tabStyles.dockTint} />
      <View style={tabStyles.dockSheen} />
    </View>
  );
}

function TabIcon({ name, color, focused }: { name: IconName; color: string; focused: boolean }) {
  return (
    <View style={[tabStyles.iconWrap, focused && tabStyles.iconWrapActive]}>
      <Icon name={name} size={21} color={color} filled={focused} strokeWidth={focused ? 2 : 1.7} />
      {focused ? <View style={tabStyles.activeDot} /> : null}
    </View>
  );
}

const tabStyles = themedStyles(() => StyleSheet.create({
  iconWrap: {
    minWidth: 48,
    height: 32,
    paddingHorizontal: 12,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapActive: {
    backgroundColor: colors.accent.muted,
  },
  activeDot: {
    position: 'absolute',
    bottom: -5,
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: colors.accent.primary,
  },
  dockBackground: {
    flex: 1,
    marginHorizontal: 12,
    borderRadius: 26,
    overflow: 'hidden',
    backgroundColor: 'transparent',
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: 'rgba(255,255,255,0.16)',
    ...Platform.select({
      android: { elevation: 0 },
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 7 },
        shadowOpacity: 0.28,
        shadowRadius: 18,
      },
    }),
  },
  dockTint: {
    ...StyleSheet.absoluteFill,
    // Lower alpha when real blur is available, higher when it is not so text stays readable.
    backgroundColor: BlurViewImpl ? 'rgba(14, 16, 22, 0.70)' : 'rgba(14, 16, 22, 0.90)',
  },
  dockSheen: {
    position: 'absolute',
    top: 0,
    left: 18,
    right: 18,
    height: StyleSheet.hairlineWidth * 2,
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
}));

const tab = (title: string, icon: IconName) => ({
  title,
  tabBarIcon: ({ color, focused }: { color: ColorValue; focused: boolean }) => (
    <TabIcon name={icon} color={String(color)} focused={focused} />
  ),
});

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const [, setThemeRevision] = useState(0);
  useEffect(() => {
    let active = true;
    const unsubscribe = subscribeThemeChanges(() => {
      if (active) setThemeRevision(value => value + 1);
    });
    loadThemePreset().finally(() => {
      if (active) setThemeRevision(value => value + 1);
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);
  const bottomOffset = Math.max(insets.bottom, 8);

  return (
    <Tabs
      initialRouteName="index"
      screenListeners={{ tabPress: () => haptic.tap() }}
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: bottomOffset,
          height: 66,
          paddingTop: 7,
          paddingBottom: 5,
          marginHorizontal: 0,
          borderTopWidth: 0,
          backgroundColor: 'transparent',
          elevation: 0,
          shadowOpacity: 0,
        },
        tabBarBackground: () => <DockBackground />,
        tabBarItemStyle: { paddingTop: 1, height: 54 },
        tabBarActiveTintColor: colors.accent.primary,
        tabBarInactiveTintColor: '#8c929d',
        tabBarLabelStyle: { fontSize: 10, fontWeight: '700', letterSpacing: 0.15, marginTop: 1 },
        tabBarHideOnKeyboard: true,
      }}
    >
      <Tabs.Screen name="watch" options={tab('Home', 'home')} />
      <Tabs.Screen name="anime" options={tab('Anime', 'eye')} />
      <Tabs.Screen name="search" options={tab('Search', 'search')} />
      <Tabs.Screen name="cowatch" options={tab('Together', 'users')} />
      <Tabs.Screen name="index" options={tab('Info', 'info')} />
      <Tabs.Screen name="movies" options={{ href: null }} />
      <Tabs.Screen name="tv-shows" options={{ href: null }} />
    </Tabs>
  );
}
