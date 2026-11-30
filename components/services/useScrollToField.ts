import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useCallback, useRef } from 'react';
import type { LayoutChangeEvent, ScrollView } from 'react-native';

/** Remembers where each form section sits so a failed save can scroll to it. */
export function useScrollToField<K extends string>(topPadding: number) {
  const scrollRef = useRef<ScrollView>(null);
  const ys = useRef<Partial<Record<K, number>>>({});
  const reducedMotion = useReducedMotion();

  const onField = useCallback(
    (key: K) => (e: LayoutChangeEvent) => {
      ys.current[key] = e.nativeEvent.layout.y;
    },
    [],
  );

  const scrollTo = useCallback(
    (key: K) => {
      scrollRef.current?.scrollTo({
        y: Math.max(0, topPadding + (ys.current[key] ?? 0) - 8),
        animated: !reducedMotion,
      });
    },
    [topPadding, reducedMotion],
  );

  return { scrollRef, onField, scrollTo };
}
