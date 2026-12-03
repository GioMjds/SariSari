import { memo, useEffect, useRef, useState } from 'react';
import { Pressable, useWindowDimensions, type LayoutChangeEvent } from 'react-native';
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  LinearTransition,
  ReduceMotion,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion as useStartupReducedMotion,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import {
  SariGroundLift,
  SariMascot,
  SARI_HOP_LIFT,
  SARI_HOP_SCALE_X,
  SARI_HOP_SCALE_Y,
  SARI_HOP_T,
  type SariState,
} from '@/components/mascot';
import { computeCaretLeft, type TargetRect } from '@/components/guides';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { SpeechBubble } from './SpeechBubble';

// Sari's size scales with the screen, within these bounds.
const HERO_MIN = 160;
const HERO_MAX = 240;
const COMPACT_MIN = 84;
const COMPACT_MAX = 104;
/** Widest the onboarding column grows, so tablets do not stretch the bubble and cards. */
export const CONTENT_MAX = 560;
// At this system font scale the bubble stacks under Sari, since beside her it would wrap too tall.
const LARGE_FONT = 1.3;
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Math.round(n)));
const HOP_MS = 260;
const HOP_END = Math.max(...SARI_HOP_T);
const HOPS = 3;
const RESIZE = { duration: 450, easing: Easing.bezier(0.2, 0.8, 0.2, 1) };
const LAYOUT = LinearTransition.duration(RESIZE.duration).easing(RESIZE.easing);
/** Same timing as the stage resize, for zones that move when the stage does. */
export const STAGE_LAYOUT = LAYOUT;
// Mirror the container's px-4 and gap-3 and the tail's w-4, to place the tail without measuring.
const STAGE_PAD = 16;
const STAGE_GAP = 12;
const TAIL = 16;

interface SariStageProps {
  state: SariState;
  line: string;
  /** Screen index. A change sends Sari off one side and back in from the other. */
  stepKey: number;
  mode: 'hero' | 'compact';
  /** Fires each time Sari lands and her bubble is about to show. */
  onLanded?: () => void;
  /** Window rect of the lit spotlight target; the bubble tail points down at it. */
  pointAt?: TargetRect | null | undefined;
  /** Each change makes Sari hop once, as a reaction to a correct action. */
  cheer?: number;
  /** Tapping Sari; she stays decorative to screen readers, so this is never the only way to anything. */
  onPress?: (() => void) | undefined;
}

/**
 * Sari and her speech bubble. On each new screen she exits in the direction
 * of travel, then hops in from the other side and lands before she speaks.
 * Only this one Sari is ever mounted; she is decorative, the bubble talks.
 */
export const SariStage = memo(function SariStage({ state, line, stepKey, mode, onLanded, pointAt, cheer = 0, onPress }: SariStageProps) {
  // The app hook is false on the first frame; Reanimated's is synchronous but never updates.
  const startupReduced = useStartupReducedMotion();
  const reducedMotion = useReducedMotion() || startupReduced;
  const { width: windowWidth, height, fontScale } = useWindowDimensions();
  const width = Math.min(windowWidth, CONTENT_MAX);
  // The column is centred, so its left edge sits this far in from the window edge.
  const edge = (windowWidth - width) / 2;
  const heroSize = clamp(Math.min(width * 0.5, height * 0.3), HERO_MIN, HERO_MAX);
  const compactSize = clamp(width * 0.24, COMPACT_MIN, COMPACT_MAX);
  const unit = heroSize / 200;
  const size = mode === 'hero' ? heroSize : compactSize;
  const stacked = mode === 'hero' || fontScale >= LARGE_FONT;

  // What is on stage lags the props while Sari is still walking off.
  const [shown, setShown] = useState({ state, line, stepKey });
  const [landed, setLanded] = useState(false);
  const slotX = useRef<number | null>(null);
  // Bumped per change, so a walk-off cut short by another change never swaps in stale content.
  const run = useRef(0);
  // Direction of a walk-off in progress (true = forward), or null when Sari is on stage.
  const leaving = useRef<boolean | null>(null);
  const onLandedRef = useRef(onLanded);
  onLandedRef.current = onLanded;

  const travel = useSharedValue(-width);
  const fade = useSharedValue(reducedMotion ? 0 : 1);
  const hop = useSharedValue(0);
  const scale = useSharedValue(size / heroSize);
  const lift = useDerivedValue(() =>
    interpolate(hop.value, SARI_HOP_T, SARI_HOP_LIFT, Extrapolation.CLAMP) * unit,
  );

  const land = () => {
    // An entrance hop can finish after a newer walk-off began; stay quiet then.
    if (leaving.current !== null) return;
    setLanded(true);
    onLandedRef.current?.();
  };

  const enter = (fromRight: boolean) => {
    if (reducedMotion) {
      travel.value = 0;
      fade.value = 0;
      fade.value = withTiming(1, { duration: 150, reduceMotion: ReduceMotion.Never }, () =>
        scheduleOnRN(land),
      );
      return;
    }
    const offset = (slotX.current ?? 0) + size + 24;
    travel.value = fromRight ? width : -offset;
    travel.value = withSpring(0, { damping: 14, stiffness: 140, mass: 1 });
    hop.value = 0;
    hop.value = withRepeat(
      withTiming(HOP_END, { duration: HOP_MS, easing: Easing.linear }),
      HOPS,
      false,
      (finished) => {
        if (finished) scheduleOnRN(land);
      },
    );
  };

  // First entrance waits for layout, so Sari starts just off the left edge.
  const onSlotLayout = (e: LayoutChangeEvent) => {
    const first = slotX.current === null;
    slotX.current = e.nativeEvent.layout.x;
    if (first) enter(false);
  };

  useEffect(() => {
    const id = ++run.current;
    if (stepKey === shown.stepKey) {
      if (shown.state !== state || shown.line !== line) setShown({ state, line, stepKey });
      // Back on the same screen before the walk-off ended: walk straight back in.
      if (leaving.current !== null) enter(leaving.current);
      leaving.current = null;
      return;
    }
    const forward = stepKey > shown.stepKey;
    const next = { state, line, stepKey };
    const swap = () => {
      if (id !== run.current) return;
      leaving.current = null;
      setShown(next);
      enter(!forward);
    };
    leaving.current = forward;
    setLanded(false);
    if (reducedMotion) {
      fade.value = withTiming(0, { duration: 150, reduceMotion: ReduceMotion.Never }, () =>
        scheduleOnRN(swap),
      );
      return;
    }
    const exitTo = forward ? width : -((slotX.current ?? 0) + size + 24);
    travel.value = withTiming(exitTo, { duration: 280, easing: Easing.in(Easing.quad) }, () =>
      scheduleOnRN(swap),
    );
    // enter and swap only read refs and shared values, plus the props captured above.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, line, stepKey]);

  useEffect(() => {
    scale.value = withTiming(size / heroSize, RESIZE);
  }, [size, heroSize, scale]);

  // One hop per new cheer; a mount with a cheer already counted stays still.
  const lastCheer = useRef(cheer);
  useEffect(() => {
    if (cheer === lastCheer.current) return;
    lastCheer.current = cheer;
    if (reducedMotion) return;
    hop.value = 0;
    hop.value = withTiming(HOP_END, { duration: HOP_MS, easing: Easing.linear });
  }, [cheer, reducedMotion, hop]);

  const travelStyle = useAnimatedStyle(() => ({
    opacity: fade.value,
    transform: [{ translateX: travel.value }],
  }));
  const scaleStyle = useAnimatedStyle(() => ({
    transformOrigin: [0, 0, 0],
    transform: [{ scale: scale.value }],
  }));
  const hopStyle = useAnimatedStyle(() => ({
    transformOrigin: [100 * unit, 185 * unit, 0],
    transform: [
      { translateY: -lift.value },
      { scaleX: interpolate(hop.value, SARI_HOP_T, SARI_HOP_SCALE_X, Extrapolation.CLAMP) },
      { scaleY: interpolate(hop.value, SARI_HOP_T, SARI_HOP_SCALE_Y, Extrapolation.CLAMP) },
    ],
  }));

  // The stage spans the window, so the bubble's edges follow from the layout constants.
  const bubbleLeft = edge + (stacked ? STAGE_PAD : STAGE_PAD + compactSize + STAGE_GAP);
  const tailX = pointAt
    ? computeCaretLeft(pointAt, bubbleLeft, width - (bubbleLeft - edge) - STAGE_PAD, TAIL)
    : undefined;
  return (
    <Animated.View
      layout={LAYOUT}
      className={`px-4 py-2 gap-3 ${stacked ? 'items-center' : 'flex-row items-center'}`}
    >
      <Animated.View layout={LAYOUT} onLayout={onSlotLayout} style={{ width: size, height: size }}>
        <Animated.View style={travelStyle}>
          <Animated.View style={scaleStyle}>
            <SariGroundLift.Provider value={lift}>
              <Animated.View style={hopStyle}>
                <Pressable
                  onPress={onPress}
                  disabled={!onPress}
                  accessible={false}
                  importantForAccessibility="no-hide-descendants"
                >
                  <SariMascot state={shown.state} size={heroSize} />
                </Pressable>
              </Animated.View>
            </SariGroundLift.Provider>
          </Animated.View>
        </Animated.View>
      </Animated.View>
      <Animated.View layout={LAYOUT} className={stacked ? 'self-stretch' : 'flex-1'}>
        <SpeechBubble
          key={shown.line}
          line={shown.line}
          tail={stacked ? 'up' : 'left'}
          pointX={tailX}
          show={landed}
        />
      </Animated.View>
    </Animated.View>
  );
});
