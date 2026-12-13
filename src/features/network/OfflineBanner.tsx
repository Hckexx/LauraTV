import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../theme/colors';
import { useOnline } from './connectivity';
import { themedStyles } from '../../theme/themed';

/** Slim pill under the status bar. Tells people it's their connection, not a broken server. */
export function OfflineBanner() {
  const online = useOnline();
  const insets = useSafeAreaInsets();
  if (online) return null;
  return (
    <View pointerEvents="none" style={[styles.wrap, { top: insets.top + 6 }]}>
      <View style={styles.pill}>
        <View style={styles.dot} />
        <Text style={styles.text}>No connection. Check your internet.</Text>
      </View>
    </View>
  );
}

const styles = themedStyles(() => StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center', zIndex: 999 },
  pill: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999,
    backgroundColor: colors.bg.elevated, borderWidth: 1, borderColor: colors.border.accent,
  },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.status.warning },
  text: { fontSize: 11.5, fontWeight: '700', color: colors.text.primary },
}));
