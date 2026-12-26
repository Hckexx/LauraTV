import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../theme/colors';
import { useServerStatus } from '../../services/media-api/server-status';
import { themedStyles } from '../../theme/themed';

/** A slim pill at the top of the screen while loading is slow or the phone is offline. Server details go to LauraAdmin, not here. */
export function ServerStatusBanner() {
  const { waking, offline } = useServerStatus();
  const insets = useSafeAreaInsets();
  const visible = offline || waking;
  const opacity = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    Animated.timing(opacity, { toValue: visible ? 1 : 0, duration: 220, useNativeDriver: true }).start();
  }, [visible, opacity]);

  useEffect(() => {
    if (!visible) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0.4, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [visible, pulse]);

  const text = offline ? "You're offline. Check your connection." : 'Slow connection. Still loading…';
  const dot = offline ? colors.status.danger : colors.accent.primary;

  return (
    <Animated.View pointerEvents="none" style={[styles.wrap, { top: insets.top + 6, opacity }]}>
      <View style={styles.pill}>
        <Animated.View style={[styles.dot, { backgroundColor: dot, opacity: offline ? 1 : pulse }]} />
        <Text style={styles.text} numberOfLines={1}>{text}</Text>
      </View>
    </Animated.View>
  );
}

const styles = themedStyles(() => StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center', zIndex: 50, elevation: 50 },
  pill: {
    flexDirection: 'row', alignItems: 'center', gap: 8, maxWidth: '92%',
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999,
    backgroundColor: colors.bg.elevated, borderWidth: 1, borderColor: colors.border.medium,
  },
  dot: { width: 7, height: 7, borderRadius: 4 },
  text: { color: colors.text.primary, fontSize: 12, fontWeight: '600' },
}));
