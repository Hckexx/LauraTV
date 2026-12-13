import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors } from '../../theme/colors';
import { themedStyles } from '../../theme/themed';

type Props = {
  /** 'bottom' fades from transparent (top) into the page background (bottom). */
  direction?: 'bottom' | 'top';
  steps?: number;
  style?: StyleProp<ViewStyle>;
};

/**
 * Dependency-free gradient: a stack of thin strips whose opacity eases toward
 * the page background. Avoids the hard edge a single translucent block leaves
 * on backdrops, without needing a native gradient module.
 */
export function FadeOverlay({ direction = 'bottom', steps = 24, style }: Props) {
  const strips = Array.from({ length: steps }, (_, i) => {
    const t = (i + 1) / steps;
    const eased = Math.pow(t, 1.7);
    return direction === 'bottom' ? eased : 1 - eased + 1 / steps;
  });

  return (
    <View pointerEvents="none" style={[styles.wrap, style]}>
      {strips.map((opacity, i) => (
        <View key={i} style={[styles.strip, { opacity: Math.min(1, opacity) }]} />
      ))}
    </View>
  );
}

const styles = themedStyles(() => StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'column',
  },
  strip: {
    flex: 1,
    backgroundColor: colors.bg.base,
  },
}));
