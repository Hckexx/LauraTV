import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, Animated, Easing, DimensionValue, LayoutChangeEvent } from 'react-native';
import { colors } from '../../theme/colors';
import { themedStyles } from '../../theme/themed';

interface SkeletonProps {
  width?: DimensionValue;
  height?: DimensionValue;
  borderRadius?: number;
  style?: object;
}

const BAND_OPACITY = [0.015, 0.035, 0.06, 0.085, 0.06, 0.035, 0.015];

/** Dark placeholder with a soft light band sweeping across (shimmer). */
export const Skeleton: React.FC<SkeletonProps> = ({
  width = '100%',
  height = 20,
  borderRadius = 8,
  style,
}) => {
  const progress = useRef(new Animated.Value(0)).current;
  const [layoutWidth, setLayoutWidth] = useState(0);

  useEffect(() => {
    const animation = Animated.loop(
      Animated.timing(progress, {
        toValue: 1,
        duration: 1400,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: true,
      }),
    );
    animation.start();
    return () => animation.stop();
  }, [progress]);

  const bandWidth = Math.max(80, layoutWidth * 0.7);
  const translateX = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [-bandWidth, layoutWidth + bandWidth * 0.2],
  });

  return (
    <View
      onLayout={(e: LayoutChangeEvent) => setLayoutWidth(e.nativeEvent.layout.width)}
      style={[styles.skeleton, { width, height, borderRadius }, style]}
    >
      {layoutWidth > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[styles.band, { width: bandWidth, transform: [{ translateX }] }]}
        >
          {BAND_OPACITY.map((opacity, index) => (
            <View key={index} style={{ flex: 1, backgroundColor: `rgba(255,255,255,${opacity})` }} />
          ))}
        </Animated.View>
      ) : null}
    </View>
  );
};

export const MediaCardSkeleton: React.FC = () => {
  return (
    <View style={styles.cardSkeletonContainer}>
      <Skeleton width="100%" height={230} borderRadius={12} />
      <View style={styles.cardInfoSkeleton}>
        <Skeleton width="80%" height={14} borderRadius={4} />
        <Skeleton width="40%" height={10} borderRadius={4} style={{ marginTop: 6 }} />
      </View>
    </View>
  );
};

export const MediaGridSkeleton: React.FC<{ count?: number }> = ({ count = 6 }) => {
  return (
    <View style={styles.gridContainer}>
      {Array.from({ length: count }).map((_, index) => (
        <View key={index} style={styles.gridItem}>
          <MediaCardSkeleton />
        </View>
      ))}
    </View>
  );
};

export const SearchRowSkeleton: React.FC<{ count?: number }> = ({ count = 6 }) => (
  <View>
    {Array.from({ length: count }).map((_, index) => (
      <View key={index} style={styles.rowSkeleton}>
        <Skeleton width={62} height={93} borderRadius={5} />
        <View style={styles.rowSkeletonText}>
          <Skeleton width="65%" height={14} borderRadius={4} />
          <Skeleton width="35%" height={10} borderRadius={4} />
          <Skeleton width="90%" height={10} borderRadius={4} />
        </View>
      </View>
    ))}
  </View>
);

const styles = themedStyles(() => StyleSheet.create({
  rowSkeleton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 12,
  },
  rowSkeletonText: {
    flex: 1,
    gap: 8,
  },
  skeleton: {
    backgroundColor: colors.bg.raised,
    overflow: 'hidden',
  },
  band: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    flexDirection: 'row',
  },
  cardSkeletonContainer: {
    width: '100%',
    borderRadius: 12,
    overflow: 'hidden',
  },
  cardInfoSkeleton: {
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 8,
    justifyContent: 'space-between',
  },
  gridItem: {
    width: '48%',
    marginBottom: 16,
  },
}));
