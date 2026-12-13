import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Icon } from '../../components/common/Icon';
import { colors } from '../../theme/colors';
import { useAnnouncementInbox } from './inbox-store';
import { themedStyles } from '../../theme/themed';

export function AnnouncementBell() {
  const router = useRouter();
  const { unreadCount } = useAnnouncementInbox();
  return (
    <TouchableOpacity
      style={styles.button}
      onPress={() => router.push('/inbox' as never)}
      activeOpacity={0.7}
      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      accessibilityLabel={unreadCount ? `Notifications, ${unreadCount} unread` : 'Notifications'}
    >
      <Icon name="bell" size={21} color={colors.text.primary} />
      {unreadCount > 0 ? <View style={styles.dot} /> : null}
    </TouchableOpacity>
  );
}

const styles = themedStyles(() => StyleSheet.create({
  button: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  dot: {
    position: 'absolute', top: 7, right: 8, width: 9, height: 9, borderRadius: 5,
    backgroundColor: colors.accent.primary, borderWidth: 1.5, borderColor: colors.bg.base,
  },
}));
