import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  LayoutChangeEvent,
  PanResponder,
  Platform,
  Pressable,
  useWindowDimensions,
  View,
} from 'react-native';
import { Easing } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FontAwesome } from '@expo/vector-icons';
import { AnimatePresence, MotiView } from 'moti';
import { useTranslation } from 'react-i18next';
import { StyledText } from '@/components/elements';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useToastStore } from '@/stores';
import { Toast as ToastType } from '@/types/ui/Toast.types';

// Tone carries meaning through icon + spoken label, never color alone; hex is for the icon only.
const TONES = {
  default: {
    icon: 'bell',
    labelKey: 'toastToneDefault',
    tile: 'bg-paper-100',
    border: 'border-paper-300',
    color: '#564E45',
    action: 'text-persimmon-700',
    bar: 'bg-ink-400',
  },
  success: {
    icon: 'check-circle',
    labelKey: 'toastToneSuccess',
    tile: 'bg-sage-50',
    border: 'border-sage-200',
    color: '#3D5E1B',
    action: 'text-sage-600',
    bar: 'bg-sage-600',
  },
  danger: {
    icon: 'exclamation-circle',
    labelKey: 'toastToneDanger',
    tile: 'bg-semantic-danger-50',
    border: 'border-semantic-danger-100',
    color: '#C13030',
    action: 'text-semantic-danger',
    bar: 'bg-semantic-danger',
  },
  info: {
    icon: 'info-circle',
    labelKey: 'toastToneInfo',
    tile: 'bg-semantic-info-50',
    border: 'border-semantic-info-100',
    color: '#2E6FA8',
    action: 'text-semantic-info',
    bar: 'bg-semantic-info',
  },
  warning: {
    icon: 'exclamation-triangle',
    labelKey: 'toastToneWarning',
    tile: 'bg-semantic-warning-50',
    border: 'border-semantic-warning-100',
    color: '#8F5A0A',
    action: 'text-semantic-warning-700',
    bar: 'bg-semantic-warning',
  },
} as const;

// Collapsed stack offsets for the 2nd/3rd card peeking under the front toast.
const STACK = [
  { y: 0, scale: 1, opacity: 1 },
  { y: 10, scale: 0.95, opacity: 0.9 },
  { y: 18, scale: 0.9, opacity: 0.7 },
  { y: 24, scale: 0.85, opacity: 0 },
];

const EXPANDED_GAP = 8;
const FALLBACK_HEIGHT = 64;

interface ToastItemProps {
  toast: ToastType;
  index: number;
  expandedY?: number;
  // False when the expanded list has no room left for this row.
  fits?: boolean;
  totalCount?: number;
  isExpanded?: boolean;
  onToggleExpand?: () => void;
  onHeight?: (id: string, height: number) => void;
  onDismiss: (id: string) => void;
}

export const ToastItem = memo(function ToastItem({
  toast,
  index,
  expandedY = 0,
  fits = true,
  totalCount = 1,
  isExpanded = false,
  onToggleExpand,
  onHeight,
  onDismiss,
}: ToastItemProps) {
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  const dragY = useRef(new Animated.Value(0)).current;

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 6,
        onPanResponderMove: (_, g) => {
          if (g.dy < 0) dragY.setValue(g.dy);
        },
        onPanResponderRelease: (_, g) => {
          if (g.dy < -35 || g.vy < -0.4) {
            // Reduce Motion skips the slide; the exit fade still plays.
            if (reducedMotion) return onDismiss(toast.id);
            Animated.timing(dragY, {
              toValue: -120,
              duration: 160,
              useNativeDriver: true,
            }).start(() => onDismiss(toast.id));
          } else if (reducedMotion) {
            dragY.setValue(0);
          } else {
            Animated.spring(dragY, {
              toValue: 0,
              useNativeDriver: true,
              bounciness: 8,
              speed: 16,
            }).start();
          }
        },
      }),
    [dragY, onDismiss, reducedMotion, toast.id],
  );

  const tone = TONES[toast.variant || 'default'] ?? TONES.default;
  const room = width - insets.left - insets.right;
  const toastWidth = Math.min(540, room - 32);
  const duration = toast.duration ?? 4000;
  const canStack = totalCount > 1;
  const label = `${t(tone.labelKey)}: ${toast.message}`;

  const target = isExpanded
    ? { y: expandedY, scale: 1, opacity: fits ? 1 : 0 }
    : STACK[Math.min(index, STACK.length - 1)]!;
  const pose = { translateY: target.y, scale: target.scale };
  const hidden = target.opacity === 0;

  // iOS ignores accessibilityLiveRegion, so announce once, and only while visible.
  const announced = useRef(false);
  useEffect(() => {
    if (announced.current || hidden || Platform.OS !== 'ios') return;
    announced.current = true;
    AccessibilityInfo.announceForAccessibility(label);
  }, [hidden, label]);

  // A finger on the toast pauses every countdown; unmounting mid-touch must release.
  const hold = useToastStore((s) => s.hold);
  const release = useToastStore((s) => s.release);
  const held = useToastStore((s) => s.holds > 0);
  const left = useToastStore((s) => s.leftMs[toast.id]) ?? duration;
  const holding = useRef(false);
  const setHold = useCallback(
    (on: boolean) => {
      if (holding.current === on) return;
      holding.current = on;
      if (on) hold();
      else release();
    },
    [hold, release],
  );
  useEffect(() => () => setHold(false), [setHold]);

  // Reduce Motion keeps the layout and swaps movement for a short fade.
  const transition = reducedMotion
    ? {
        opacity: { type: 'timing' as const, duration: 150 },
        translateY: { type: 'timing' as const, duration: 0 },
        scale: { type: 'timing' as const, duration: 0 },
      }
    : { type: 'spring' as const, damping: 22, stiffness: 240, mass: 0.8 };

  return (
    <MotiView
      from={
        reducedMotion
          ? { opacity: 0, ...pose }
          : { opacity: 0, scale: 0.94, translateY: -16 }
      }
      animate={{ opacity: target.opacity, ...pose }}
      exit={
        reducedMotion
          ? { opacity: 0 }
          : { opacity: 0, scale: 0.96, translateY: -12 }
      }
      transition={transition}
      style={{
        position: 'absolute',
        top: 0,
        left: insets.left + (room - toastWidth) / 2,
        width: toastWidth,
        zIndex: 9999 - index,
      }}
      pointerEvents={hidden ? 'none' : 'auto'}
      accessibilityElementsHidden={hidden}
      importantForAccessibility={hidden ? 'no-hide-descendants' : 'auto'}
    >
      <Animated.View
        {...panResponder.panHandlers}
        onTouchStart={() => setHold(true)}
        onTouchEnd={() => setHold(false)}
        onTouchCancel={() => setHold(false)}
        style={{ transform: [{ translateY: dragY }] }}
      >
        <View
          onLayout={(e: LayoutChangeEvent) =>
            onHeight?.(toast.id, e.nativeEvent.layout.height)
          }
          className={`w-full bg-paper-50 border ${tone.border} rounded-xl shadow-paper-lift overflow-hidden flex-row items-center pl-3 pr-1 py-2.5 gap-1`}
          style={{ minHeight: 60 }}
        >
          <Pressable
            onPress={canStack ? onToggleExpand : undefined}
            accessibilityLiveRegion="polite"
            accessibilityRole={canStack ? 'button' : 'alert'}
            accessibilityLabel={label}
            accessibilityHint={
              canStack
                ? t(isExpanded ? 'toastCollapseHint' : 'toastExpandHint')
                : undefined
            }
            accessibilityState={canStack ? { expanded: isExpanded } : undefined}
            className="flex-1 flex-row items-center gap-3 pr-2"
          >
            <View
              className={`w-9 h-9 rounded-lg items-center justify-center ${tone.tile}`}
            >
              <FontAwesome name={tone.icon} size={16} color={tone.color} />
            </View>

            <StyledText
              variant="semibold"
              className="flex-1 text-ink-900 text-h3"
              numberOfLines={3}
              maxFontSizeMultiplier={1.3}
            >
              {toast.message}
            </StyledText>

            {!isExpanded && index === 0 && canStack && (
              <View className="bg-paper-100 border border-paper-300 px-2 py-0.5 rounded-pill">
                <StyledText
                  variant="semibold"
                  className="text-caption text-ink-600"
                >
                  +{totalCount - 1}
                </StyledText>
              </View>
            )}
          </Pressable>

          {toast.action && (
            <Pressable
              onPress={() => {
                try {
                  toast.action?.onPress();
                } catch (err) {
                  console.error('Toast action error:', err);
                }
                onDismiss(toast.id);
              }}
              accessibilityRole="button"
              accessibilityLabel={toast.action.label}
              hitSlop={{ top: 2, bottom: 2 }}
              className="min-h-[44px] min-w-[44px] px-3 rounded-lg items-center justify-center active:bg-paper-100"
            >
              <StyledText
                variant="extrabold"
                className={`text-body ${tone.action}`}
                numberOfLines={1}
                maxFontSizeMultiplier={1.3}
              >
                {toast.action.label}
              </StyledText>
            </Pressable>
          )}

          <Pressable
            onPress={() => onDismiss(toast.id)}
            accessibilityRole="button"
            accessibilityLabel={t('toastDismissA11y')}
            hitSlop={4}
            className="w-11 h-11 rounded-pill items-center justify-center active:bg-paper-100"
          >
            <FontAwesome name="times" size={14} color="#564E45" />
          </Pressable>

          {duration > 0 && !reducedMotion && !held && (
            <MotiView
              key={left}
              from={{ scaleX: left / duration }}
              animate={{ scaleX: 0 }}
              transition={{
                type: 'timing',
                duration: left,
                easing: Easing.linear,
              }}
              className={`absolute bottom-0 left-0 right-0 h-[3px] ${tone.bar}`}
              style={{ opacity: 0.35, transformOrigin: 'left' }}
            />
          )}
        </View>
      </Animated.View>
    </MotiView>
  );
});

export const Toast = () => {
  const toasts = useToastStore((s) => s.toasts);
  const removeToast = useToastStore((s) => s.removeToast);
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [isExpanded, setIsExpanded] = useState(false);
  const [heights, setHeights] = useState<Record<string, number>>({});

  // Reading the expanded list pauses every countdown.
  const hold = useToastStore((s) => s.hold);
  const release = useToastStore((s) => s.release);
  useEffect(() => {
    if (!isExpanded) return;
    hold();
    return release;
  }, [isExpanded, hold, release]);

  // A lone toast has nothing to expand; gone toasts drop their measurements.
  useEffect(() => {
    if (toasts.length < 2) setIsExpanded(false);
    setHeights((h) => {
      const keep = Object.keys(h).filter((id) => toasts.some((x) => x.id === id));
      return keep.length === Object.keys(h).length
        ? h
        : Object.fromEntries(keep.map((id) => [id, h[id]!]));
    });
  }, [toasts]);

  const onHeight = useCallback((id: string, h: number) => {
    setHeights((prev) => (prev[id] === h ? prev : { ...prev, [id]: h }));
  }, []);
  const onToggleExpand = useCallback(() => setIsExpanded((prev) => !prev), []);

  // Expanded rows stack by measured height; rows past the screen's room hide instead of spilling off it.
  const room = height - insets.top - insets.bottom - 24;
  let offset = 0;
  const rows = toasts.map((toast, i) => {
    const h = heights[toast.id] ?? FALLBACK_HEIGHT;
    const row = (
      <ToastItem
        key={toast.id}
        toast={toast}
        index={i}
        expandedY={offset}
        fits={i === 0 || offset + h <= room}
        totalCount={toasts.length}
        isExpanded={isExpanded}
        onToggleExpand={onToggleExpand}
        onHeight={onHeight}
        onDismiss={removeToast}
      />
    );
    offset += h + EXPANDED_GAP;
    return row;
  });

  return (
    <View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        top: insets.top + 12,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 9999,
        elevation: 9999,
        alignItems: 'center',
      }}
    >
      <AnimatePresence>{rows}</AnimatePresence>
    </View>
  );
};

export const ToastContainer = Toast;
