import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Pressable, View } from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion as useStartupReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { StyledText } from '@/components/elements';
import { useReducedMotion } from '@/hooks/useReducedMotion';

const WORD_MS = 35;
const TAIL = 16;
const APPEAR_DELAY_MS = 120;

interface SpeechBubbleProps {
  line: string;
  /** Points the tail at Sari: up when she stands above, left when beside. */
  tail: 'up' | 'left';
  /** Tail offset from the bubble's left edge; when set, the tail points down at the spotlight target instead. */
  pointX?: number | undefined;
  /** False while Sari travels; the bubble keeps its space but stays hidden. */
  show: boolean;
}

/**
 * Sari's speech bubble. It appears after she lands, reveals the line word by
 * word, and shows the full line on tap. Screen readers hear each line once.
 * Remount it per line (key={line}) so every line starts fresh.
 */
export function SpeechBubble({ line, tail, pointX, show }: SpeechBubbleProps) {
  // The app hook is false on the first frame; Reanimated's is synchronous but never updates.
  const startupReduced = useStartupReducedMotion();
  const reducedMotion = useReducedMotion() || startupReduced;
  const words = line.split(' ');
  const [count, setCount] = useState(0);
  const announced = useRef(false);
  const appear = useSharedValue(0);

  useEffect(() => {
    if (!show) {
      appear.value = 0;
      return;
    }
    if (!announced.current) {
      announced.current = true;
      AccessibilityInfo.announceForAccessibility(line);
    }
    if (reducedMotion) {
      setCount(words.length);
      appear.value = withTiming(1, { duration: 150, reduceMotion: ReduceMotion.Never });
      return;
    }
    appear.value = withDelay(
      APPEAR_DELAY_MS,
      withTiming(1, { duration: 180, easing: Easing.out(Easing.quad) }),
    );
    let shown = 0;
    const timer = setInterval(() => {
      shown += 1;
      setCount(shown);
      if (shown >= words.length) clearInterval(timer);
    }, WORD_MS);
    return () => clearInterval(timer);
    // words follows line, and this component remounts per line.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show, reducedMotion]);

  const style = useAnimatedStyle(() => ({
    opacity: appear.value,
    transform: [{ scale: 0.96 + 0.04 * appear.value }],
  }));

  const visible = words.slice(0, count).join(' ');
  const hidden = words.slice(count).join(' ');

  return (
    <Animated.View style={style}>
      <Pressable
        onPress={() => setCount(words.length)}
        accessible
        accessibilityLabel={line}
        className="min-h-[80px] justify-center rounded-card border border-paper-300 bg-paper-50 px-5 py-4"
      >
        <StyledText variant="medium" className="text-lg leading-[26px] text-ink-900">
          {visible}
          {/* Unrevealed words keep their space so the bubble never resizes mid-line. */}
          <StyledText variant="medium" style={{ color: 'transparent' }}>
            {count > 0 && hidden ? ` ${hidden}` : hidden}
          </StyledText>
        </StyledText>
      </Pressable>
      {/* Sits outside the rounded box so Android never clips it, and covers the border where they meet. */}
      <View
        pointerEvents="none"
        className={`absolute rotate-45 border-paper-300 bg-paper-50 ${
          pointX !== undefined
            ? 'border-b border-r'
            : tail === 'up'
              ? 'border-l border-t'
              : 'border-b border-l'
        }`}
        style={[
          { width: TAIL, height: TAIL },
          pointX !== undefined
            ? { bottom: -TAIL / 2, left: pointX }
            : tail === 'up'
              ? { top: -TAIL / 2, left: '50%', marginLeft: -TAIL / 2 }
              : { left: -TAIL / 2, top: '50%', marginTop: -TAIL / 2 },
        ]}
      />
    </Animated.View>
  );
}
