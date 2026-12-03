import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { StyleSheet, type LayoutChangeEvent } from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import {
  computeCutout,
  guideTheme,
  isWithinBand,
  measureNode,
  measureScrollViewport,
  scrollNodeIntoView,
  type ScrollRef,
  type TargetRect,
  type ViewInstance,
} from '@/components/guides';
import { cutoutPath, roundedRectPath } from './cutoutPath';
import { ONBOARDING_COLORS } from './palette';

const MOVE_MS = 300;
const MOVE_EASING = Easing.bezier(0.2, 0.8, 0.2, 1);
const FADE_MS = 150;
const RADIUS = guideTheme.cutoutRadius;
// Lighter than the app guides' dim: the owner works inside the lit field and still reads the rest.
const SCRIM_OPACITY = 0.5;
const SCROLL_MARGIN = 24;
// The keyboard grows the scroll content every frame; re-measure once it stops, not per frame.
const SETTLE_MS = 120;

const AnimatedPath = Animated.createAnimatedComponent(Path);

type Registry = {
  register: (id: string, node: ViewInstance) => () => void;
  moved: (id: string) => void;
};

const SpotlightContext = createContext<Registry | null>(null);

/**
 * Marks a view the spotlight can light. Spread the result on a View: the ref
 * registers it, and onLayout reports when it moves or resizes.
 */
export function useOnboardingTarget(id: string) {
  const registry = useContext(SpotlightContext);
  const ref = useCallback(
    (node: ViewInstance | null) => (node && registry ? registry.register(id, node) : undefined),
    [registry, id],
  );
  const onLayout = useCallback(() => registry?.moved(id), [registry, id]);
  return { ref, onLayout, collapsable: false } as const;
}

interface SpotlightProps {
  /** The target to light, or null for no dim. */
  targetId: string | null;
  /** The work area's scroll view, so an off-screen target scrolls into view. */
  scrollRef: ScrollRef;
  /** The lit target's window rect, or null when nothing is lit. */
  onTarget: (rect: TargetRect | null) => void;
  children: ReactNode;
}

/**
 * Dims the work area except the current target. Render it as the direct child
 * of the scroll content: the dim then scrolls, slides and resizes with the
 * targets, so a hole only needs measuring when its target or the area changes.
 * It never takes touches or screen-reader focus.
 */
export function Spotlight({ targetId, scrollRef, onTarget, children }: SpotlightProps) {
  const nodes = useRef(new Map<string, ViewInstance>());
  const overlay = useRef<ViewInstance>(null);
  const active = useRef(targetId);
  active.current = targetId;
  const onTargetRef = useRef(onTarget);
  onTargetRef.current = onTarget;
  const lit = useRef(false);
  // Bumped per measure, so a slow measure never overrides a newer one.
  const run = useRef(0);
  const [sized, setSized] = useState(false);
  const frameWidth = useRef(0);
  const settle = useRef<ReturnType<typeof setTimeout> | null>(null);

  const frameW = useSharedValue(0);
  const frameH = useSharedValue(0);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const width = useSharedValue(0);
  const height = useSharedValue(0);
  const opacity = useSharedValue(0);

  const measure = useCallback(async () => {
    const token = ++run.current;
    const id = active.current;
    const node = id ? nodes.current.get(id) : undefined;
    if (!node) {
      if (lit.current) {
        lit.current = false;
        opacity.value = withTiming(0, { duration: FADE_MS, reduceMotion: ReduceMotion.Never });
        onTargetRef.current(null);
      }
      return;
    }

    const [box, rect] = await Promise.all([measureNode(overlay.current), measureNode(node)]);
    if (token !== run.current || !box || !rect) return;

    const hole = computeCutout(
      { ...rect, x: rect.x - box.x, y: rect.y - box.y },
      guideTheme.cutoutPadding,
      box,
    );
    if (lit.current) {
      // Under Reduce Motion the default System setting jumps straight to the new hole.
      const move = { duration: MOVE_MS, easing: MOVE_EASING };
      x.value = withTiming(hole.x, move);
      y.value = withTiming(hole.y, move);
      width.value = withTiming(hole.width, move);
      height.value = withTiming(hole.height, move);
    } else {
      // The first hole appears in place instead of flying in from the corner.
      x.value = hole.x;
      y.value = hole.y;
      width.value = hole.width;
      height.value = hole.height;
      opacity.value = withTiming(1, { duration: FADE_MS, reduceMotion: ReduceMotion.Never });
      lit.current = true;
    }
    onTargetRef.current(rect);

    // shortcut: the viewport ignores the keyboard; KeyboardAwareScrollView already scrolls a focused input clear of it.
    const view = await measureScrollViewport(scrollRef.current);
    if (token === run.current && view && !isWithinBand(rect, view.y, view.y + view.height)) {
      void scrollNodeIntoView(scrollRef.current, node, SCROLL_MARGIN);
    }
  }, [scrollRef, x, y, width, height, opacity]);

  const registry = useMemo<Registry>(
    () => ({
      register: (id, node) => {
        nodes.current.set(id, node);
        if (active.current === id) void measure();
        return () => {
          if (nodes.current.get(id) === node) nodes.current.delete(id);
          if (active.current === id) void measure();
        };
      },
      moved: (id) => {
        if (active.current === id) void measure();
      },
    }),
    [measure],
  );

  useEffect(() => {
    void measure();
  }, [targetId, measure]);

  useEffect(
    () => () => {
      if (settle.current) clearTimeout(settle.current);
    },
    [],
  );

  const onLayout = (e: LayoutChangeEvent) => {
    const { width: w, height: h } = e.nativeEvent.layout;
    frameW.value = w;
    frameH.value = h;
    setSized(w > 0);
    if (settle.current) clearTimeout(settle.current);
    if (w !== frameWidth.current) {
      frameWidth.current = w;
      void measure();
      return;
    }
    // A height-only change is the keyboard spacer or content growing; measure after it settles.
    settle.current = setTimeout(() => void measure(), SETTLE_MS);
  };

  const fade = useAnimatedStyle(() => ({ opacity: opacity.value }));
  const dimProps = useAnimatedProps(() => ({
    d: cutoutPath(
      { width: frameW.value, height: frameH.value },
      { x: x.value, y: y.value, width: width.value, height: height.value },
      RADIUS,
    ),
  }));
  const ringProps = useAnimatedProps(() => ({
    d: roundedRectPath(
      { x: x.value, y: y.value, width: width.value, height: height.value },
      RADIUS,
    ),
  }));

  return (
    <SpotlightContext.Provider value={registry}>
      {children}
      <Animated.View
        ref={overlay}
        collapsable={false}
        onLayout={onLayout}
        pointerEvents="none"
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
        style={[StyleSheet.absoluteFill, fade]}
      >
        {sized && (
          <Svg width="100%" height="100%">
            <AnimatedPath
              animatedProps={dimProps}
              fill={ONBOARDING_COLORS.scrim}
              fillOpacity={SCRIM_OPACITY}
              fillRule="evenodd"
            />
            <AnimatedPath
              animatedProps={ringProps}
              fill="none"
              stroke={ONBOARDING_COLORS.action}
              strokeWidth={2}
            />
          </Svg>
        )}
      </Animated.View>
    </SpotlightContext.Provider>
  );
}
