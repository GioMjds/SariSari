import React, { useEffect, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
  type LayoutChangeEvent,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, Mask, Rect } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { FontAwesome5 } from '@expo/vector-icons';
import { StyledText } from '@/components/elements';
import { SariMascot, type SariState } from '@/components/mascot';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import {
  computeCaretLeft,
  computeTooltipPlacement,
  placeInGap,
} from './layout';
import { guideTheme as t } from './theme';
import type { Hole } from './types';

const DEFAULT_CARD_HEIGHT = 150;
const PERSIMMON_600 = '#C8460F';
// Claims every touch and survives view flattening, so taps never fall through the dim.
const BLOCK = {
  collapsable: false,
  onStartShouldSetResponder: () => true,
} as const;

type Props = {
  title: string;
  body: string;
  mascot: SariState;
  index: number;
  total: number;
  /** Empty = centered card with no spotlight. */
  holes: Hole[];
  /** The final "your turn" step: its hole lets taps through to the real button. */
  isEnd: boolean;
  onNext: () => void;
  onFinish: () => void;
};

export function GuideOverlay({
  title,
  body,
  mascot,
  index,
  total,
  holes,
  isEnd,
  onNext,
  onFinish,
}: Props) {
  const { t: tr } = useTranslation('guides');
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const [cardHeight, setCardHeight] = useState(DEFAULT_CARD_HEIGHT);

  const dimOpacity = useSharedValue(reduceMotion ? 1 : 0);
  const cardOpacity = useSharedValue(0);
  const ringOpacity = useSharedValue(1);
  const ringScale = useSharedValue(1);
  const tapThrough = isEnd && holes.length === 1;

  // Fade the dim in once when the guide opens.
  useEffect(() => {
    if (!reduceMotion) dimOpacity.value = withTiming(1, { duration: 200 });
  }, [reduceMotion, dimOpacity]);

  // Cross-fade the card on every step change.
  useEffect(() => {
    cardOpacity.value = reduceMotion ? 1 : 0;
    if (!reduceMotion) cardOpacity.value = withTiming(1, { duration: 220 });
  }, [index, reduceMotion, cardOpacity]);

  // Ring pulse; the tap-through ring also breathes in scale. Static for reduced motion.
  useEffect(() => {
    if (reduceMotion) {
      ringOpacity.value = 1;
      ringScale.value = 1;
      return;
    }
    ringOpacity.value = withRepeat(
      withSequence(
        withTiming(0.45, { duration: 700 }),
        withTiming(1, { duration: 700 }),
      ),
      -1,
    );
    ringScale.value = tapThrough
      ? withRepeat(
          withSequence(
            withTiming(1.05, { duration: 700 }),
            withTiming(1, { duration: 700 }),
          ),
          -1,
        )
      : 1;
  }, [reduceMotion, tapThrough, ringOpacity, ringScale]);

  const dimStyle = useAnimatedStyle(() => ({ opacity: dimOpacity.value }));
  const cardStyle = useAnimatedStyle(() => ({ opacity: cardOpacity.value }));
  const ringStyle = useAnimatedStyle(() => ({
    opacity: ringOpacity.value,
    transform: [{ scale: ringScale.value }],
  }));

  // One hole: card above or below with a caret. Several: the tallest gap between them. None: centered.
  const { placement, top } =
    holes.length === 1
      ? computeTooltipPlacement(holes[0]!, height, cardHeight, 12, insets)
      : {
          placement: 'below' as const,
          top:
            holes.length > 1
              ? placeInGap(holes, height, cardHeight, 12, insets)
              : Math.max(insets.top + 12, (height - cardHeight) / 2),
        };
  const cardWidth = width - t.sideMargin * 2;
  const showCaret = holes.length === 1;
  const caretLeft = showCaret
    ? computeCaretLeft(holes[0]!, t.sideMargin, cardWidth, t.caretSize)
    : 0;

  const onCardLayout = (e: LayoutChangeEvent) => {
    const h = e.nativeEvent.layout.height;
    if (Math.abs(h - cardHeight) > 1) setCardHeight(h);
  };

  const hole = holes[0];

  return (
    <View
      style={[StyleSheet.absoluteFill, { zIndex: t.overlayZIndex }]}
      pointerEvents="box-none"
      accessibilityViewIsModal={!tapThrough}
      importantForAccessibility="yes"
    >
      {/* Visual layer only: black dim with rounded holes cut by an SVG mask. */}
      <Animated.View
        style={[StyleSheet.absoluteFill, dimStyle]}
        pointerEvents="none"
      >
        <Svg width={width} height={height}>
          <Defs>
            <Mask
              id="guide-dim"
              x={0}
              y={0}
              width={width}
              height={height}
              maskUnits="userSpaceOnUse"
            >
              <Rect x={0} y={0} width={width} height={height} fill="#fff" />
              {holes.map((h, i) => (
                <Rect
                  key={i}
                  x={h.x}
                  y={h.y}
                  width={h.width}
                  height={h.height}
                  rx={h.radius}
                  ry={h.radius}
                  fill="#000"
                />
              ))}
            </Mask>
          </Defs>
          <Rect
            x={0}
            y={0}
            width={width}
            height={height}
            fill="#000"
            fillOpacity={t.dimOpacity}
            mask="url(#guide-dim)"
          />
        </Svg>

        {holes.map((h, i) => (
          <Animated.View
            key={i}
            className="absolute border-2 border-persimmon-500"
            style={[
              {
                top: h.y,
                left: h.x,
                width: h.width,
                height: h.height,
                borderRadius: h.radius,
              },
              ringStyle,
            ]}
          />
        ))}
      </Animated.View>

      {/* Touch layer. The tap-through step leaves its hole open; every other step blocks the whole app. */}
      {tapThrough && hole ? (
        <>
          <View
            {...BLOCK}
            className="absolute"
            style={{ top: 0, left: 0, right: 0, height: hole.y }}
          />
          <View
            {...BLOCK}
            className="absolute"
            style={{ top: hole.y + hole.height, left: 0, right: 0, bottom: 0 }}
          />
          <View
            {...BLOCK}
            className="absolute"
            style={{ top: hole.y, left: 0, width: hole.x, height: hole.height }}
          />
          <View
            {...BLOCK}
            className="absolute"
            style={{
              top: hole.y,
              left: hole.x + hole.width,
              right: 0,
              height: hole.height,
            }}
          />
        </>
      ) : (
        <View {...BLOCK} style={StyleSheet.absoluteFill} />
      )}

      <Animated.View
        onLayout={onCardLayout}
        className="absolute rounded-xl border border-paper-300 bg-paper-50 p-4 shadow-paper-lift"
        style={[{ top, left: t.sideMargin, right: t.sideMargin }, cardStyle]}
      >
        {showCaret ? (
          <View
            className={`absolute rotate-45 bg-paper-50 border-paper-300 ${
              placement === 'below' ? 'border-l border-t' : 'border-r border-b'
            }`}
            style={{
              width: t.caretSize,
              height: t.caretSize,
              left: caretLeft,
              ...(placement === 'below'
                ? { top: -t.caretSize / 2 }
                : { bottom: -t.caretSize / 2 }),
            }}
          />
        ) : null}

        <View className="flex-row items-center gap-x-3">
          <SariMascot
            state={mascot}
            size={isEnd ? t.endMascotSize : t.mascotSize}
            animated={false}
          />
          <View className="flex-1">
            <StyledText
              variant="extrabold"
              className="text-ink-900 text-base"
              accessibilityRole="header"
            >
              {title}
            </StyledText>
            <StyledText variant="regular" className="text-ink-600 text-sm mt-1">
              {body}
            </StyledText>
          </View>
        </View>

        {tapThrough ? (
          <View className="flex-row items-center gap-x-2 mt-3 self-start rounded-full bg-persimmon-50 px-3 py-1.5">
            <FontAwesome5
              name="hand-point-up"
              size={12}
              color={PERSIMMON_600}
            />
            <StyledText
              variant="semibold"
              className="text-persimmon-700 text-xs"
            >
              {tr('tapHint')}
            </StyledText>
          </View>
        ) : null}

        <View className="flex-row items-center justify-between mt-4">
          {isEnd ? (
            <View />
          ) : (
            <Pressable
              onPress={onFinish}
              accessibilityRole="button"
              accessibilityLabel={tr('skipLabel')}
              hitSlop={8}
              className="justify-center min-w-[48px] min-h-[48px]"
            >
              <StyledText variant="semibold" className="text-ink-500 text-sm">
                {tr('skip')}
              </StyledText>
            </Pressable>
          )}

          <View
            className="flex-row items-center gap-x-1.5"
            accessible
            accessibilityLabel={tr('stepOf', { current: index + 1, total })}
          >
            {Array.from({ length: total }, (_, i) => (
              <View
                key={i}
                className={`h-2 rounded-full ${i === index ? 'w-5 bg-persimmon-600' : 'w-2 bg-ink-200'}`}
              />
            ))}
          </View>

          {tapThrough ? (
            <Pressable
              onPress={onFinish}
              accessibilityRole="button"
              accessibilityLabel={tr('laterLabel')}
              className="min-h-[48px] justify-center rounded-full border border-ink-200 bg-paper-50 px-5 active:bg-paper-100"
            >
              <StyledText variant="extrabold" className="text-ink-700 text-sm">
                {tr('later')}
              </StyledText>
            </Pressable>
          ) : (
            <Pressable
              onPress={isEnd ? onFinish : onNext}
              accessibilityRole="button"
              accessibilityLabel={isEnd ? tr('finishLabel') : tr('nextLabel')}
              className="min-h-[48px] justify-center rounded-full bg-persimmon-600 px-6 active:bg-persimmon-700"
            >
              <StyledText variant="extrabold" className="text-paper-50 text-sm">
                {isEnd ? tr('gotIt') : tr('next')}
              </StyledText>
            </Pressable>
          )}
        </View>
      </Animated.View>
    </View>
  );
}
