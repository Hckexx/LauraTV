import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { isInWatchlist, toggleWatchlist } from '../../services/storage/watchlist';
import { colors } from '../../theme/colors';
import { haptic } from '../../utils/haptics';
import type { MediaType } from '../../types/media';
import { themedStyles } from '../../theme/themed';

type Props = {
  id: number;
  mediaType: MediaType;
  title: string;
  posterPath: string | null | undefined;
  rating?: number;
  year?: string;
};

/** Icon-only My List toggle for dense rows. */
export function WatchlistIconButton({ id, mediaType, title, posterPath, rating, year }: Props) {
  const [inList, setInList] = useState(false);

  useEffect(() => {
    let active = true;
    void isInWatchlist(id, mediaType).then((status) => {
      if (active) setInList(status);
    });
    return () => {
      active = false;
    };
  }, [id, mediaType]);

  const handlePress = useCallback(async () => {
    haptic.light();
    setInList((value) => !value); // optimistic
    const result = await toggleWatchlist({
      id,
      mediaType,
      title,
      posterPath: posterPath || null,
      rating,
      year,
      addedAt: new Date().toISOString(),
    });
    setInList(result.added);
  }, [id, mediaType, posterPath, rating, title, year]);

  return (
    <Pressable
      onPress={handlePress}
      hitSlop={10}
      accessibilityRole="button"
      accessibilityLabel={inList ? `Remove ${title} from My List` : `Add ${title} to My List`}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      <Ionicons
        name={inList ? 'bookmark' : 'bookmark-outline'}
        size={20}
        color={inList ? colors.accent.primary : colors.text.secondary}
      />
    </Pressable>
  );
}

const styles = themedStyles(() => StyleSheet.create({
  button: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
}));
