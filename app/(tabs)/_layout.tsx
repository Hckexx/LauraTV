import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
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

const tabStyles = themedStyles(() => StyleSheet.create({
  root: { position: 'absolute', left: 0, right: 0, paddingHorizontal: SIDE },
  dock: { height: DOCK_HEIGHT, borderRadius: 28 },
  row: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  item: { flex: 1, height: DOCK_HEIGHT, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 10, fontWeight: '700', letterSpacing: 0.15, marginTop: 3 },
  pill: {
    position: 'absolute',
    top: 7,
    left: 0,
    height: DOCK_HEIGHT - 14,
    borderRadius: 22,
    backgroundColor: colors.accent.muted,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: colors.accent.border,
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -10,
    minWidth: 16,
    height: 16,
    paddingHorizontal: 4,
    borderRadius: 8,
    backgroundColor: '#ef4444',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: '800' },
  dockBackground: {
    ...StyleSheet.absoluteFill,
    borderRadius: 28,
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

const tab = (title: string, icon: IconName) => ({ title, tabBarIcon: icon as unknown as never });

type BarRoute = { key: string; name: string; params?: object };
type BarProps = {
  state: { index: number; routes: BarRoute[] };
  descriptors: Record<string, { options: { title?: string; href?: unknown; tabBarIcon?: unknown; tabBarBadge?: string | number } }>;
  navigation: {
    emit: (e: { type: string; target: string; canPreventDefault?: boolean }) => { defaultPrevented: boolean };
    navigate: (name: string, params?: object) => void;
  };
};

const DOCK_HEIGHT = 66;
const SIDE = 12;

/** One tab: the icon springs up when it becomes active and the label fades to the accent colour. */
function DockItem({ icon, label, focused, badge, onPress, onLongPress }: {
  icon: IconName; label: string; focused: boolean; badge?: string | number;
  onPress: () => void; onLongPress: () => void;
}) {
  const lift = useRef(new Animated.Value(focused ? 1 : 0)).current;
  const press = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    Animated.spring(lift, { toValue: focused ? 1 : 0, useNativeDriver: true, friction: 6, tension: 180 }).start();
  }, [focused, lift]);
  const color = focused ? colors.accent.primary : '#8c929d';
  const translateY = lift.interpolate({ inputRange: [0, 1], outputRange: [1, -2] });
  const scale = lift.interpolate({ inputRange: [0, 1], outputRange: [1, 1.14] });
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: focused }}
      onPress={onPress}
      onLongPress={onLongPress}
      onPressIn={() => Animated.timing(press, { toValue: 0.88, duration: 90, easing: Easing.out(Easing.quad), useNativeDriver: true }).start()}
      onPressOut={() => Animated.spring(press, { toValue: 1, useNativeDriver: true, friction: 5, tension: 220 }).start()}
      style={tabStyles.item}
    >
      <Animated.View style={{ alignItems: 'center', transform: [{ scale: press }] }}>
        <Animated.View style={{ transform: [{ translateY }, { scale }] }}>
          <Icon name={icon} size={22} color={color} filled={focused} strokeWidth={focused ? 2 : 1.7} />
          {badge !== undefined && badge !== '' ? (
            <View style={tabStyles.badge}>
              {typeof badge === 'number' || String(badge).length <= 2 ? <Text style={tabStyles.badgeText}>{badge}</Text> : null}
            </View>
          ) : null}
        </Animated.View>
        <Text style={[tabStyles.label, { color }]} numberOfLines={1}>{label}</Text>
      </Animated.View>
    </Pressable>
  );
}

/** Floating frosted dock with a highlight pill that slides to the active tab. */
function PremiumTabBar({ state, descriptors, navigation, bottomOffset }: BarProps & { bottomOffset: number }) {
  const routes = state.routes.filter((r) => descriptors[r.key]?.options.href !== null);
  const activeKey = state.routes[state.index]?.key;
  const activeIdx = Math.max(0, routes.findIndex((r) => r.key === activeKey));
  const [width, setWidth] = useState(0);
  const slide = useRef(new Animated.Value(activeIdx)).current;
  useEffect(() => {
    Animated.spring(slide, { toValue: activeIdx, useNativeDriver: true, friction: 8, tension: 120 }).start();
  }, [activeIdx, slide]);
  const itemWidth = width > 0 ? width / Math.max(1, routes.length) : 0;
  const pillWidth = Math.max(0, itemWidth - 14);
  return (
    <View style={[tabStyles.root, { bottom: bottomOffset }]} pointerEvents="box-none">
      <View style={tabStyles.dock} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        <DockBackground />
        {itemWidth > 0 ? (
          <Animated.View
            pointerEvents="none"
            style={[
              tabStyles.pill,
              { width: pillWidth, transform: [{ translateX: Animated.add(Animated.multiply(slide, itemWidth), new Animated.Value(7)) }] },
            ]}
          />
        ) : null}
        <View style={tabStyles.row}>
          {routes.map((route) => {
            const options = descriptors[route.key].options;
            const focused = route.key === activeKey;
            const onPress = () => {
              const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (!focused && !event.defaultPrevented) navigation.navigate(route.name, route.params);
            };
            return (
              <DockItem
                key={route.key}
                icon={options.tabBarIcon as unknown as IconName}
                label={options.title ?? route.name}
                focused={focused}
                badge={options.tabBarBadge}
                onPress={onPress}
                onLongPress={() => navigation.emit({ type: 'tabLongPress', target: route.key })}
              />
            );
          })}
        </View>
      </View>
    </View>
  );
}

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
      tabBar={(props) => <PremiumTabBar {...(props as unknown as BarProps)} bottomOffset={bottomOffset} />}
      screenOptions={{
        headerShown: false,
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
