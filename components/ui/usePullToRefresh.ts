import { useCallback, useEffect, useMemo } from 'react';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';
import { Gesture } from 'react-native-gesture-handler';
import {
  useDerivedValue,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

type ScrollEvent = NativeSyntheticEvent<NativeScrollEvent>;

interface PullToRefreshOptions {
  isRefreshing: boolean;
  onRefresh: () => void | Promise<void>;
  refreshThreshold: number;
  onScroll?: ((e: ScrollEvent) => void) | undefined;
}

/** Pull gesture, header progress and a scroll handler that still forwards the caller's onScroll. */
export function usePullToRefresh({
  isRefreshing,
  onRefresh,
  refreshThreshold,
  onScroll,
}: PullToRefreshOptions) {
  const isAtTop = useSharedValue(true);
  const pullY = useSharedValue(0);
  const touchStartY = useSharedValue(0);
  const virtualScrollY = useDerivedValue(() => -pullY.value);

  const handleScroll = useCallback(
    (e: ScrollEvent) => {
      isAtTop.value = e.nativeEvent.contentOffset.y <= 0;
      onScroll?.(e);
    },
    [isAtTop, onScroll],
  );

  const triggerRefresh = useCallback(() => {
    void onRefresh();
  }, [onRefresh]);

  // Activate only for a downward pull at the top, otherwise fail so the native scroll is never cancelled.
  const panGesture = useMemo(
    () =>
      Gesture.Pan()
        .manualActivation(true)
        .onTouchesDown((event) => {
          touchStartY.value = event.allTouches[0]?.absoluteY ?? 0;
        })
        .onTouchesMove((event, state) => {
          if (!isAtTop.value) {
            state.fail();
            return;
          }
          const dy = (event.allTouches[0]?.absoluteY ?? 0) - touchStartY.value;
          if (dy > 20) state.activate();
          else if (dy < -10) state.fail();
        })
        .onUpdate((event) => {
          if (!isAtTop.value) return;
          pullY.value = Math.max(
            0,
            Math.min(event.translationY * 0.5, refreshThreshold * 1.6),
          );
        })
        .onEnd(() => {
          if (pullY.value >= refreshThreshold) {
            pullY.value = withSpring(refreshThreshold, {
              damping: 16,
              stiffness: 140,
            });
            scheduleOnRN(triggerRefresh);
          } else {
            pullY.value = withTiming(0, { duration: 200 });
          }
        }),
    [isAtTop, pullY, refreshThreshold, touchStartY, triggerRefresh],
  );

  useEffect(() => {
    if (isRefreshing) {
      pullY.value = withSpring(refreshThreshold, {
        damping: 16,
        stiffness: 140,
      });
    } else {
      pullY.value = withTiming(0, { duration: 250 });
    }
  }, [isRefreshing, pullY, refreshThreshold]);

  return { panGesture, virtualScrollY, handleScroll };
}
