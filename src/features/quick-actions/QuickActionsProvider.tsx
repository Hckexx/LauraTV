import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Icon, type IconName } from '../../components/common/Icon';
import { getPosterUrl } from '../../services/media-api/helpers';
import { isInWatchlist, toggleWatchlist } from '../../services/storage/watchlist';
import { colors } from '../../theme/colors';
import { haptic } from '../../utils/haptics';
import { shareTitle } from '../../utils/share';
import { themedStyles } from '../../theme/themed';

export type QuickActionItem =
  | {
      kind: 'media';
      id: number;
      mediaType: 'movie' | 'tv';
      title: string;
      posterPath: string | null | undefined;
      rating?: number;
      year?: string;
    }
  | {
      kind: 'anime';
      malId: number;
      title: string;
      posterUrl: string | null | undefined;
      subtitle?: string;
    };

type Ctx = { open: (item: QuickActionItem) => void };
const QuickActionsContext = createContext<Ctx>({ open: () => {} });
export const useQuickActions = () => useContext(QuickActionsContext);

type Action = { key: string; label: string; icon: IconName; onPress: () => void; accent?: boolean };

export function QuickActionsProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [item, setItem] = useState<QuickActionItem | null>(null);
  const [inList, setInList] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastAnim = useRef(new Animated.Value(0)).current;
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
  }, []);

  const open = useCallback((next: QuickActionItem) => {
    haptic.medium();
    setItem(next);
    if (next.kind === 'media') {
      setInList(false);
      void isInWatchlist(next.id, next.mediaType).then(setInList);
    }
  }, []);

  const close = useCallback(() => setItem(null), []);

  const showToast = useCallback((message: string) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast(message);
    Animated.timing(toastAnim, { toValue: 1, duration: 180, useNativeDriver: true }).start();
    toastTimer.current = setTimeout(() => {
      Animated.timing(toastAnim, { toValue: 0, duration: 220, useNativeDriver: true }).start(() => setToast(null));
    }, 1800);
  }, [toastAnim]);

  const actions = useMemo<Action[]>(() => {
    if (!item) return [];
    if (item.kind === 'anime') {
      return [
        { key: 'play', label: 'Play episode 1', icon: 'play', accent: true, onPress: () => { haptic.light(); close(); router.push(`/watch/${item.malId}?type=mal&episode=1` as never); } },
        { key: 'details', label: 'Details & episodes', icon: 'info', onPress: () => { haptic.tap(); close(); router.push(`/anime/${item.malId}` as never); } },
        { key: 'share', label: 'Share', icon: 'share', onPress: () => { haptic.tap(); close(); void shareTitle('anime', item.malId, item.title); } },
      ];
    }
    const list: Action[] = [
      {
        key: 'play', label: 'Play', icon: 'play', accent: true,
        onPress: () => {
          haptic.light(); close();
          const extra = item.mediaType === 'tv' ? '&season=1&episode=1' : '';
          router.push(`/watch/${item.id}?type=${item.mediaType}${extra}` as never);
        },
      },
      {
        key: 'list', label: inList ? 'Remove from My List' : 'Add to My List', icon: inList ? 'check' : 'plus',
        onPress: async () => {
          haptic.light();
          const result = await toggleWatchlist({
            id: item.id, mediaType: item.mediaType, title: item.title,
            posterPath: item.posterPath || null, rating: item.rating, year: item.year,
            addedAt: new Date().toISOString(),
          });
          close();
          showToast(result.added ? 'Added to My List' : 'Removed from My List');
        },
      },
      { key: 'details', label: 'Details', icon: 'info', onPress: () => { haptic.tap(); close(); router.push(`/${item.mediaType}/${item.id}` as never); } },
      {
        key: 'together', label: 'Watch together', icon: 'users',
        onPress: () => {
          haptic.tap(); close();
          const extra = item.mediaType === 'tv' ? '&season=1&episode=1' : '';
          router.push(`/(tabs)/cowatch?type=${item.mediaType}&id=${item.id}${extra}` as never);
        },
      },
      { key: 'share', label: 'Share', icon: 'share', onPress: () => { haptic.tap(); close(); void shareTitle(item.mediaType, item.id, item.title); } },
    ];
    return list;
  }, [item, inList, close, router, showToast]);

  const poster = item ? (item.kind === 'media' ? getPosterUrl(item.posterPath) : item.posterUrl) : null;
  const meta = item
    ? item.kind === 'media'
      ? `${item.mediaType === 'movie' ? 'Movie' : 'Series'}${item.year ? ` · ${item.year}` : ''}${item.rating ? ` · ★ ${item.rating.toFixed(1)}` : ''}`
      : item.subtitle ?? 'Anime'
    : '';

  return (
    <QuickActionsContext.Provider value={useMemo(() => ({ open }), [open])}>
      {children}

      <Modal visible={!!item} transparent animationType="fade" onRequestClose={close} statusBarTranslucent>
        <Pressable style={styles.backdrop} onPress={close}>
          <Pressable style={styles.sheet} onPress={() => {}}>
            <View style={styles.grabber} />
            <View style={styles.header}>
              <View style={styles.thumb}>
                {poster ? <Image source={{ uri: poster }} style={StyleSheet.absoluteFill} contentFit="cover" /> : null}
              </View>
              <View style={styles.headerText}>
                <Text style={styles.title} numberOfLines={2}>{item?.title}</Text>
                <Text style={styles.meta} numberOfLines={1}>{meta}</Text>
              </View>
            </View>
            <View style={styles.actions}>
              {actions.map((action) => (
                <Pressable
                  key={action.key}
                  onPress={action.onPress}
                  style={({ pressed }) => [styles.action, pressed && styles.actionPressed]}
                  accessibilityRole="button"
                >
                  <View style={[styles.actionIcon, action.accent && styles.actionIconAccent]}>
                    <Icon name={action.icon} size={18} color={action.accent ? colors.bg.base : colors.text.primary} />
                  </View>
                  <Text style={styles.actionLabel}>{action.label}</Text>
                  <Icon name="chevron-right" size={16} color={colors.text.faint} />
                </Pressable>
              ))}
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {toast ? (
        <Animated.View
          pointerEvents="none"
          style={[styles.toast, { opacity: toastAnim, transform: [{ translateY: toastAnim.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }] }]}
        >
          <Icon name="check" size={15} color={colors.accent.primary} />
          <Text style={styles.toastText}>{toast}</Text>
        </Animated.View>
      ) : null}
    </QuickActionsContext.Provider>
  );
}

const styles = themedStyles(() => StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.6)' },
  sheet: {
    backgroundColor: colors.bg.surface,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: colors.border.subtle,
    paddingBottom: 24,
    maxWidth: 560,
    width: '100%',
    alignSelf: 'center',
  },
  grabber: { alignSelf: 'center', width: 38, height: 4, borderRadius: 2, marginTop: 10, backgroundColor: colors.border.medium },
  header: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 14 },
  thumb: { width: 52, height: 78, borderRadius: 8, overflow: 'hidden', backgroundColor: colors.bg.raised },
  headerText: { flex: 1 },
  title: { color: colors.text.primary, fontSize: 17, fontWeight: '800', letterSpacing: -0.3 },
  meta: { color: colors.text.faint, fontSize: 12, fontWeight: '600', marginTop: 4 },
  actions: { paddingHorizontal: 14, gap: 4 },
  action: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 11, paddingHorizontal: 8, borderRadius: 12 },
  actionPressed: { backgroundColor: colors.bg.raised },
  actionIcon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg.raised },
  actionIconAccent: { backgroundColor: colors.accent.primary },
  actionLabel: { flex: 1, color: colors.text.primary, fontSize: 15, fontWeight: '600' },
  toast: {
    position: 'absolute',
    bottom: 96,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: colors.bg.elevated,
    borderWidth: 1,
    borderColor: colors.accent.border,
  },
  toastText: { color: colors.text.primary, fontSize: 13, fontWeight: '600' },
}));
