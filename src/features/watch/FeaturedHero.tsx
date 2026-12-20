import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { FadeOverlay } from '../../components/common/FadeOverlay';
import { Icon } from '../../components/common/Icon';
import { Skeleton } from '../../components/common/Skeleton';
import { movieGenres, tvGenres } from '../../config/genres';
import { getBackdropUrl } from '../../services/media-api/helpers';
import { colors } from '../../theme/colors';
import { haptic } from '../../utils/haptics';
import type { WatchDiscoveryItem } from './category-service';
import { themedStyles } from '../../theme/themed';

type Props = {
  items: WatchDiscoveryItem[];
  isLoading?: boolean;
  /** Keys like "movie:123" for items already in My List. */
  savedKeys?: Set<string>;
  onToggleList?: (item: WatchDiscoveryItem) => void;
};

const HERO_HEIGHT = 430;
const AUTO_ADVANCE_MS = 6500;
const PARALLAX = 0.18;

const GENRE_NAMES = new Map<string, string>([
  ...movieGenres.map((g) => [`movie:${g.id}`, g.name] as [string, string]),
  ...tvGenres.map((g) => [`tv:${g.id}`, g.name] as [string, string]),
]);

const shortGenre = (name: string) =>
  name.replace('Science Fiction', 'Sci-Fi').replace('Action & Adventure', 'Action').replace('Sci-Fi & Fantasy', 'Sci-Fi');

type SlideProps = {
  item: WatchDiscoveryItem;
  index: number;
  width: number;
  active: boolean;
  scrollX: Animated.Value;
  saved: boolean;
  onToggleList?: (item: WatchDiscoveryItem) => void;
};

function HeroSlide({ item, index, width, active, scrollX, saved, onToggleList }: SlideProps) {
  const router = useRouter();
  const zoom = useRef(new Animated.Value(1)).current;
  const title = item.title || item.name || 'Untitled';
  const year = (item.release_date || item.first_air_date || '').slice(0, 4);
  const backdropUrl = getBackdropUrl(item.backdrop_path);
  const kind = item.media_type === 'movie' ? 'Movie' : 'Series';

  const genres = useMemo(
    () =>
      (item.genre_ids ?? [])
        .map((gid) => GENRE_NAMES.get(`${item.media_type}:${gid}`))
        .filter((g): g is string => !!g)
        .slice(0, 3)
        .map(shortGenre),
    [item.genre_ids, item.media_type],
  );

  // Slow Ken Burns push-in on the active slide.
  useEffect(() => {
    zoom.setValue(1);
    if (!active) return;
    const anim = Animated.timing(zoom, {
      toValue: 1.12,
      duration: AUTO_ADVANCE_MS + 2500,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    });
    anim.start();
    return () => anim.stop();
  }, [active, zoom]);

  const translateX = scrollX.interpolate({
    inputRange: [(index - 1) * width, index * width, (index + 1) * width],
    outputRange: [-width * PARALLAX, 0, width * PARALLAX],
    extrapolate: 'clamp',
  });

  return (
    <View style={[styles.slide, { width }]}>
      {backdropUrl ? (
        <Animated.View
          style={[
            styles.backdrop,
            { left: -width * PARALLAX, width: width * (1 + PARALLAX * 2) },
            { transform: [{ translateX }, { scale: zoom }] },
          ]}
        >
          <Image source={{ uri: backdropUrl }} style={StyleSheet.absoluteFill} contentFit="cover" transition={220} />
        </Animated.View>
      ) : null}
      <FadeOverlay style={styles.fade} steps={28} />

      <View style={styles.content}>
        <Text style={styles.meta}>
          {kind}
          {year ? `  ·  ${year}` : ''}
          {item.vote_average ? `  ·  ★ ${item.vote_average.toFixed(1)}` : ''}
        </Text>
        <Text style={styles.title} numberOfLines={2}>{title}</Text>
        {genres.length > 0 ? (
          <View style={styles.chips}>
            {genres.map((g) => (
              <View key={g} style={styles.chip}>
                <Text style={styles.chipText}>{g}</Text>
              </View>
            ))}
          </View>
        ) : null}
        {item.overview ? (
          <Text style={styles.overview} numberOfLines={2}>{item.overview}</Text>
        ) : null}

        <View style={styles.actions}>
          <Pressable
            onPress={() => {
              haptic.light();
              router.push(`/watch/${item.id}?type=${item.media_type}` as never);
            }}
            accessibilityRole="button"
            accessibilityLabel={`Play ${title}`}
            style={({ pressed }) => [styles.playButton, pressed && styles.pressed]}
          >
            <Icon name="play" size={16} color={colors.bg.base} />
            <Text style={styles.playText}>Play</Text>
          </Pressable>
          <Pressable
            onPress={() => {
              haptic.light();
              onToggleList?.(item);
            }}
            accessibilityRole="button"
            accessibilityLabel={saved ? `Remove ${title} from My List` : `Add ${title} to My List`}
            style={({ pressed }) => [styles.listButton, saved && styles.listButtonActive, pressed && styles.pressed]}
          >
            <Icon name={saved ? 'check' : 'plus'} size={16} color={saved ? colors.accent.primary : colors.text.primary} />
            <Text style={[styles.listText, saved && styles.listTextActive]}>My List</Text>
          </Pressable>
          <Pressable
            onPress={() => {
              haptic.tap();
              router.push(`/${item.media_type}/${item.id}` as never);
            }}
            accessibilityRole="button"
            accessibilityLabel={`More about ${title}`}
            style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
          >
            <Icon name="info" size={18} color={colors.text.primary} />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

export function FeaturedHero({ items, isLoading = false, savedKeys, onToggleList }: Props) {
  const { width } = useWindowDimensions();
  const listRef = useRef<{ scrollToIndex: (params: { index: number; animated?: boolean }) => void } | null>(null);
  const scrollX = useRef(new Animated.Value(0)).current;
  const [index, setIndex] = useState(0);
  const indexRef = useRef(0);
  const draggingRef = useRef(false);
  const count = items.length;

  const goTo = useCallback((next: number) => {
    indexRef.current = next;
    setIndex(next);
  }, []);

  // Auto-advance; restarts whenever the slide changes (so a manual swipe resets the timer).
  useEffect(() => {
    if (count < 2) return;
    const timer = setTimeout(() => {
      if (draggingRef.current) return;
      const next = (indexRef.current + 1) % count;
      listRef.current?.scrollToIndex({ index: next, animated: true });
      goTo(next);
    }, AUTO_ADVANCE_MS);
    return () => clearTimeout(timer);
  }, [count, index, goTo]);

  // Keep the pager aligned if the screen is rotated / resized.
  useEffect(() => {
    if (count > 0) listRef.current?.scrollToIndex({ index: indexRef.current, animated: false });
  }, [width, count]);

  const handleMomentumEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    draggingRef.current = false;
    const next = Math.round(event.nativeEvent.contentOffset.x / width);
    if (next !== indexRef.current && next >= 0 && next < count) goTo(next);
  };

  if (count === 0) {
    return isLoading ? <Skeleton width="100%" height={HERO_HEIGHT} borderRadius={0} /> : null;
  }

  return (
    <View style={styles.hero}>
      <Animated.FlatList
        ref={listRef as never}
        data={items}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => `${item.media_type}:${item.id}`}
        renderItem={({ item, index: i }) => (
          <HeroSlide
            item={item}
            index={i}
            width={width}
            active={i === index}
            scrollX={scrollX}
            saved={savedKeys?.has(`${item.media_type}:${item.id}`) ?? false}
            onToggleList={onToggleList}
          />
        )}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], { useNativeDriver: true })}
        scrollEventThrottle={16}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        onScrollBeginDrag={() => {
          draggingRef.current = true;
        }}
        onMomentumScrollEnd={handleMomentumEnd}
        onScrollToIndexFailed={() => {}}
        initialNumToRender={2}
        windowSize={3}
      />

      {count > 1 ? (
        <View style={styles.dots} pointerEvents="none">
          {items.map((item, i) => (
            <View
              key={`${item.media_type}:${item.id}`}
              style={[styles.dot, i === index && styles.dotActive]}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = themedStyles(() => StyleSheet.create({
  hero: {
    height: HERO_HEIGHT,
    backgroundColor: colors.bg.surface,
  },
  placeholder: {
    backgroundColor: colors.bg.surface,
  },
  slide: {
    height: HERO_HEIGHT,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    bottom: 0,
  },
  chips: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 10,
  },
  chip: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  chipText: {
    color: colors.text.primary,
    fontSize: 10.5,
    fontWeight: '600',
  },
  listButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border.medium,
  },
  listButtonActive: {
    backgroundColor: colors.accent.muted,
    borderColor: colors.accent.border,
  },
  listText: {
    color: colors.text.primary,
    fontSize: 14,
    fontWeight: '700',
  },
  listTextActive: {
    color: colors.accent.primary,
  },
  iconButton: {
    width: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border.medium,
  },
  fade: {
    bottom: 0,
    height: HERO_HEIGHT * 0.78,
  },
  content: {
    paddingHorizontal: 18,
    paddingBottom: 44,
  },
  meta: {
    color: colors.text.secondary,
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 6,
  },
  title: {
    color: colors.text.primary,
    fontSize: 31,
    fontWeight: '800',
    letterSpacing: -0.9,
    lineHeight: 35,
  },
  overview: {
    color: colors.text.secondary,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 8,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  playButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    minWidth: 112,
    paddingVertical: 12,
    paddingHorizontal: 22,
    borderRadius: 12,
    backgroundColor: colors.accent.primary,
  },
  playText: {
    color: colors.bg.base,
    fontSize: 14,
    fontWeight: '800',
  },
  infoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 11,
    paddingHorizontal: 18,
    borderRadius: 6,
    backgroundColor: colors.bg.elevated,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border.medium,
  },
  infoText: {
    color: colors.text.primary,
    fontSize: 14,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.75,
  },
  dots: {
    position: 'absolute',
    bottom: 16,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.28)',
  },
  dotActive: {
    width: 18,
    backgroundColor: colors.accent.primary,
  },
}));
