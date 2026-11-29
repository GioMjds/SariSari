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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { StyledText } from '@/components/elements';
import { SariMascot, type SariState } from '@/components/mascot';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import {
  computeCaretLeft,
  computeCutout,
  computeTooltipPlacement,
} from './layout';
import { guideTheme as t } from './theme';
import type { TargetRect } from './types';

const DEFAULT_TOOLTIP_HEIGHT = 150;
const DIM = 'absolute bg-ink-900/60';

type Props = {
  title: string;
  body: string;
  mascot: SariState;
  index: number;
  total: number;
  rect: TargetRect;
  onNext: () => void;
  onSkip: () => void;
};

export function GuideOverlay({
  title,
  body,
  mascot,
  index,
  total,
  rect,
  onNext,
  onSkip,
}: Props) {
  const { t: tr } = useTranslation('guides');
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const [tooltipHeight, setTooltipHeight] = useState(DEFAULT_TOOLTIP_HEIGHT);

  const cardOpacity = useSharedValue(0);
  const ringOpacity = useSharedValue(1);

  // Fade the card in on every step change.
  useEffect(() => {
    cardOpacity.value = reduceMotion ? 1 : 0;
    if (!reduceMotion) cardOpacity.value = withTiming(1, { duration: 220 });
  }, [index, reduceMotion, cardOpacity]);

  // Gentle pulse on the highlight ring; static for reduced motion.
  useEffect(() => {
    if (reduceMotion) {
      ringOpacity.value = 1;
      return;
    }
    ringOpacity.value = withRepeat(
      withSequence(
        withTiming(0.45, { duration: 700 }),
        withTiming(1, { duration: 700 }),
      ),
      -1,
    );
  }, [reduceMotion, ringOpacity]);

  const cardStyle = useAnimatedStyle(() => ({ opacity: cardOpacity.value }));
  const ringStyle = useAnimatedStyle(() => ({ opacity: ringOpacity.value }));

  const cutout = computeCutout(rect, t.cutoutPadding, { width, height });
  const { placement, top } = computeTooltipPlacement(
    cutout,
    height,
    tooltipHeight,
    12,
    insets,
  );
  const cardWidth = width - t.sideMargin * 2;
  const caretLeft = computeCaretLeft(
    cutout,
    t.sideMargin,
    cardWidth,
    t.caretSize,
  );
  const isLast = index === total - 1;

  const onCardLayout = (e: LayoutChangeEvent) => {
    const h = e.nativeEvent.layout.height;
    if (Math.abs(h - tooltipHeight) > 1) setTooltipHeight(h);
  };

  return (
    <View
      style={StyleSheet.absoluteFill}
      accessibilityViewIsModal
      importantForAccessibility="yes"
    >
      {/* Four dim panels form the spotlight cutout. They also block touches to the app below. */}
      <View
        className={DIM}
        style={{ top: 0, left: 0, right: 0, height: cutout.y }}
      />
      <View
        className={DIM}
        style={{ top: cutout.y + cutout.height, left: 0, right: 0, bottom: 0 }}
      />
      <View
        className={DIM}
        style={{
          top: cutout.y,
          left: 0,
          width: cutout.x,
          height: cutout.height,
        }}
      />
      <View
        className={DIM}
        style={{
          top: cutout.y,
          left: cutout.x + cutout.width,
          right: 0,
          height: cutout.height,
        }}
      />

      {/* Highlight ring. Has no handlers, so it also absorbs touches on the spotlighted element. */}
      <Animated.View
        className="absolute rounded-xl border-2 border-persimmon-500"
        style={[
          {
            top: cutout.y,
            left: cutout.x,
            width: cutout.width,
            height: cutout.height,
          },
          ringStyle,
        ]}
      />

      <Animated.View
        onLayout={onCardLayout}
        className="absolute rounded-xl border border-paper-300 bg-paper-50 p-4 shadow-paper-lift"
        style={[{ top, left: t.sideMargin, right: t.sideMargin }, cardStyle]}
      >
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

        <View className="flex-row items-center gap-x-3">
          <SariMascot state={mascot} size={t.mascotSize} animated={false} />
          <View className="flex-1">
            <StyledText
              variant="extrabold"
              className="text-ink-900 text-base"
              accessibilityRole="header"
            >
              {title}
            </StyledText>
            <StyledText variant="regular" className="text-ink-500 text-sm mt-1">
              {body}
            </StyledText>
          </View>
        </View>

        <View className="flex-row items-center justify-between mt-4">
          <Pressable
            onPress={onSkip}
            accessibilityRole="button"
            accessibilityLabel={tr('skipLabel')}
            hitSlop={8}
            className="justify-center min-w-[48px] min-h-[48px]"
          >
            <StyledText variant="semibold" className="text-ink-500 text-sm">
              {tr('skip')}
            </StyledText>
          </Pressable>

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

          <Pressable
            onPress={onNext}
            accessibilityRole="button"
            accessibilityLabel={isLast ? tr('finishLabel') : tr('nextLabel')}
            className="min-h-[48px] justify-center rounded-full bg-persimmon-600 px-6 active:bg-persimmon-700"
          >
            <StyledText variant="extrabold" className="text-paper-50 text-sm">
              {isLast ? tr('gotIt') : tr('next')}
            </StyledText>
          </Pressable>
        </View>
      </Animated.View>
    </View>
  );
}
