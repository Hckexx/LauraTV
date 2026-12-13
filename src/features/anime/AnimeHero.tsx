import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated, Easing, FlatList, Pressable, StyleSheet, Text, View, useWindowDimensions,
  type NativeScrollEvent, type NativeSyntheticEvent,
} from 'react-native';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { FadeOverlay } from '../../components/common/FadeOverlay';
import { Icon } from '../../components/common/Icon';
import { Skeleton } from '../../components/common/Skeleton';
import type { AnimeItem } from '../../services/jikan';
import { colors } from '../../theme/colors';
import { haptic } from '../../utils/haptics';
import { themedStyles } from '../../theme/themed';

const HERO_HEIGHT = 380;
const AUTO_ADVANCE_MS = 7000;

function Slide({ item, width, active }: { item: AnimeItem; width: number; active: boolean }) {
  const router = useRouter();
  const zoom = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    zoom.setValue(1);
    if (!active) return;
    const anim = Animated.timing(zoom, { toValue: 1.1, duration: 9000, easing: Easing.out(Easing.quad), useNativeDriver: true });
    anim.start();
    return () => anim.stop();
  }, [active, zoom]);

  const image = item.posterUrl;
  const meta = [item.type, item.year, item.episodes ? `${item.episodes} eps` : item.status === 'Currently Airing' ? 'Airing' : undefined]
    .filter(Boolean)
    .join('  ·  ');

  return (
    <View style={[styles.slide, { width }]}>
      {image ? (
        <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ scale: zoom }] }]}>
          <Image source={{ uri: image }} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition="top" transition={220} />
        </Animated.View>
      ) : null}
      <FadeOverlay style={styles.fade} steps={28} />
      <View style={styles.content}>
        <Text style={styles.meta}>{meta}{item.score ? `  ·  ★ ${item.score.toFixed(1)}` : ''}</Text>
        <Text style={styles.title} numberOfLines={2}>{item.title}</Text>
        {item.genres.length > 0 ? (
          <View style={styles.chips}>
            {item.genres.slice(0, 3).map((g) => (
              <View key={g} style={styles.chip}><Text style={styles.chipText}>{g}</Text></View>
            ))}
          </View>
        ) : null}
        <View style={styles.actions}>
          <Pressable
            onPress={() => { haptic.light(); router.push(`/watch/${item.malId}?type=mal&episode=1` as never); }}
            style={({ pressed }) => [styles.playButton, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel={`Play ${item.title}`}
          >
            <Icon name="play" size={16} color={colors.bg.base} />
            <Text style={styles.playText}>Play</Text>
          </Pressable>
          <Pressable
            onPress={() => { haptic.tap(); router.push(`/anime/${item.malId}` as never); }}
            style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}
            accessibilityRole="button"
          >
            <Icon name="list" size={16} color={colors.text.primary} />
            <Text style={styles.secondaryText}>Episodes</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

export function AnimeHero({ items, isLoading }: { items: AnimeItem[]; isLoading?: boolean }) {
  const { width } = useWindowDimensions();
  const listRef = useRef<FlatList<AnimeItem>>(null);
  const [index, setIndex] = useState(0);
  const indexRef = useRef(0);
  const dragging = useRef(false);
  const count = items.length;

  const goTo = useCallback((next: number) => { indexRef.current = next; setIndex(next); }, []);

  useEffect(() => {
    if (count < 2) return;
    const timer = setTimeout(() => {
      if (dragging.current) return;
      const next = (indexRef.current + 1) % count;
      listRef.current?.scrollToIndex({ index: next, animated: true });
      goTo(next);
    }, AUTO_ADVANCE_MS);
    return () => clearTimeout(timer);
  }, [count, index, goTo]);

  const onEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    dragging.current = false;
    const next = Math.round(e.nativeEvent.contentOffset.x / width);
    if (next !== indexRef.current && next >= 0 && next < count) goTo(next);
  };

  if (count === 0) {
    return isLoading ? <Skeleton width="100%" height={HERO_HEIGHT} borderRadius={0} /> : null;
  }

  return (
    <View style={styles.hero}>
      <FlatList
        ref={listRef}
        data={items}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        keyExtractor={(i) => String(i.malId)}
        renderItem={({ item, index: i }) => <Slide item={item} width={width} active={i === index} />}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        onScrollBeginDrag={() => { dragging.current = true; }}
        onMomentumScrollEnd={onEnd}
        onScrollToIndexFailed={() => {}}
        initialNumToRender={2}
        windowSize={3}
      />
      {count > 1 ? (
        <View style={styles.dots} pointerEvents="none">
          {items.map((it, i) => <View key={it.malId} style={[styles.dot, i === index && styles.dotActive]} />)}
        </View>
      ) : null}
    </View>
  );
}

const styles = themedStyles(() => StyleSheet.create({
  hero: { height: HERO_HEIGHT, backgroundColor: colors.bg.surface },
  slide: { height: HERO_HEIGHT, justifyContent: 'flex-end', overflow: 'hidden' },
  fade: { bottom: 0, height: HERO_HEIGHT * 0.78 },
  content: { paddingHorizontal: 16, paddingBottom: 40 },
  meta: { color: colors.text.secondary, fontSize: 12, fontWeight: '600', marginBottom: 6 },
  title: { color: colors.text.primary, fontSize: 28, fontWeight: '800', letterSpacing: -0.7, lineHeight: 32 },
  chips: { flexDirection: 'row', gap: 6, marginTop: 10 },
  chip: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.1)', borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255,255,255,0.2)' },
  chipText: { color: colors.text.primary, fontSize: 10.5, fontWeight: '600' },
  actions: { flexDirection: 'row', gap: 10, marginTop: 16 },
  playButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, minWidth: 104, paddingVertical: 11, paddingHorizontal: 20, borderRadius: 10, backgroundColor: colors.accent.primary },
  playText: { color: colors.bg.base, fontSize: 14, fontWeight: '800' },
  secondaryButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, paddingVertical: 11, paddingHorizontal: 18, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.1)', borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border.medium },
  secondaryText: { color: colors.text.primary, fontSize: 14, fontWeight: '700' },
  pressed: { opacity: 0.75, transform: [{ scale: 0.97 }] },
  dots: { position: 'absolute', bottom: 16, left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.28)' },
  dotActive: { width: 18, backgroundColor: colors.accent.primary },
}));
