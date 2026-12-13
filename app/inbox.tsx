import React from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Header } from '../src/components/common/Header';
import { Icon } from '../src/components/common/Icon';
import { colors } from '../src/theme/colors';
import { markInboxRead, useAnnouncementInbox } from '../src/features/inbox/inbox-store';
import type { AppAnnouncement } from '../src/features/announcement/types';
import { themedStyles } from '../src/theme/themed';

const TYPE_LABEL = { info: 'ANNOUNCEMENT', warning: 'NOTICE', maintenance: 'MAINTENANCE' } as const;

function formatWhen(iso: string): string {
  const then = new Date(iso);
  if (Number.isNaN(then.getTime())) return '';
  const mins = Math.floor((Date.now() - then.getTime()) / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return then.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: then.getFullYear() === new Date().getFullYear() ? undefined : 'numeric' });
}

export default function InboxScreen() {
  const { query, items, readIds, readLoaded } = useAnnouncementInbox();
  // Remember which ones were new when the page opened, so they stay highlighted while we mark them read.
  const newOnOpen = React.useRef<Set<string> | null>(null);

  React.useEffect(() => {
    if (!readLoaded || !query.data) return;
    if (newOnOpen.current === null) {
      newOnOpen.current = new Set(query.data.filter((a) => !readIds.has(a.id)).map((a) => a.id));
    }
    void markInboxRead(query.data.map((a) => a.id));
  }, [readLoaded, query.data, readIds]);

  const isNew = (a: AppAnnouncement) => newOnOpen.current?.has(a.id) ?? false;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <Header showBack showLogo={false} title="Notifications" rightAction={<View />} />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={query.isRefetching} onRefresh={() => void query.refetch()} tintColor={colors.accent.primary} />
        }
      >
        {query.isLoading ? (
          <Text style={styles.hint}>Loading...</Text>
        ) : query.isError && items.length === 0 ? (
          <View style={styles.empty}>
            <Icon name="bell" size={30} color={colors.text.faint} />
            <Text style={styles.emptyTitle}>Couldn't load notifications</Text>
            <Text style={styles.hint}>Check your connection and try again.</Text>
            <TouchableOpacity style={styles.retry} onPress={() => void query.refetch()} activeOpacity={0.8}>
              <Text style={styles.retryText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : items.length === 0 ? (
          <View style={styles.empty}>
            <Icon name="bell" size={30} color={colors.text.faint} />
            <Text style={styles.emptyTitle}>You're all caught up</Text>
            <Text style={styles.hint}>News and notices from LauraTV will show up here.</Text>
          </View>
        ) : (
          items.map((a) => {
            const warn = a.type !== 'info';
            const accent = warn ? colors.status.warning : colors.accent.primary;
            return (
              <View key={a.id} style={[styles.card, isNew(a) && styles.cardNew]}>
                <View style={styles.metaRow}>
                  <View style={[styles.tag, { borderColor: accent }]}>
                    <Text style={[styles.tagText, { color: accent }]}>{TYPE_LABEL[a.type]}</Text>
                  </View>
                  {isNew(a) ? <View style={styles.newDot} /> : null}
                  <Text style={styles.when}>{formatWhen(a.createdAt)}</Text>
                </View>
                <Text style={styles.title}>{a.title}</Text>
                <Text style={styles.message}>{a.message}</Text>
              </View>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = themedStyles(() => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg.base },
  content: { padding: 16, paddingBottom: 40, gap: 12 },
  card: {
    backgroundColor: colors.bg.surface, borderRadius: 16, padding: 16,
    borderWidth: 1, borderColor: colors.border.subtle, gap: 8,
  },
  cardNew: { borderColor: colors.border.accent, backgroundColor: colors.bg.raised },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  tag: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, borderWidth: 1 },
  tagText: { fontSize: 9, fontWeight: '800', letterSpacing: 1 },
  newDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.accent.primary },
  when: { marginLeft: 'auto', fontSize: 11, color: colors.text.faint },
  title: { fontSize: 15.5, fontWeight: '800', color: colors.text.primary },
  message: { fontSize: 13, lineHeight: 19, color: colors.text.secondary },
  empty: { alignItems: 'center', paddingTop: 80, gap: 8 },
  emptyTitle: { fontSize: 16, fontWeight: '800', color: colors.text.primary, marginTop: 6 },
  hint: { fontSize: 12.5, color: colors.text.secondary, textAlign: 'center' },
  retry: { marginTop: 10, paddingHorizontal: 18, paddingVertical: 9, borderRadius: 999, backgroundColor: colors.accent.primary },
  retryText: { fontSize: 12, fontWeight: '800', color: colors.bg.base },
}));
