import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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

const MAX_VISIBLE = 5;
const EXPANDED_GAP = 8;
const FALLBACK_HEIGHT = 64;

interface ToastItemProps {
  toast: ToastType;
  index: number;
  expandedY?: number;
  totalCount?: number;
  isExpanded?: boolean;
  onToggleExpand?: () => void;
  onHeight?: (id: string, height: number) => void;
  onDismiss: (id: string) => void;
}

export const ToastItem = ({
  toast,
  index,
  expandedY = 0,
  totalCount = 1,
  isExpanded = false,
  onToggleExpand,
  onHeight,
  onDismiss,
}: ToastItemProps) => {
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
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
            Animated.timing(dragY, {
              toValue: -120,
              duration: 160,
              useNativeDriver: true,
            }).start(() => onDismiss(toast.id));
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
    [dragY, onDismiss, toast.id],
  );

  const tone = TONES[toast.variant || 'default'] ?? TONES.default;
  const toastWidth = Math.min(540, width - 32);
  const duration = toast.duration ?? 4000;
  const canStack = totalCount > 1;
  const label = `${t(tone.labelKey)}: ${toast.message}`;

  // iOS ignores accessibilityLiveRegion, so announce on mount.
  useEffect(() => {
    if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(label);
  }, [label]);

  const target = isExpanded
    ? { y: expandedY, scale: 1, opacity: 1 }
    : STACK[Math.min(index, STACK.length - 1)]!;
  const pose = { translateY: target.y, scale: target.scale };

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
        left: (width - toastWidth) / 2,
        width: toastWidth,
        zIndex: 9999 - index,
      }}
      pointerEvents={target.opacity === 0 ? 'none' : 'auto'}
    >
      <Animated.View
        {...panResponder.panHandlers}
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

          {duration > 0 && !reducedMotion && (
            <MotiView
              from={{ scaleX: 1 }}
              animate={{ scaleX: 0 }}
              transition={{
                type: 'timing',
                duration,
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
};

export const Toast = () => {
  const toasts = useToastStore((s) => s.toasts);
  const removeToast = useToastStore((s) => s.removeToast);
  const insets = useSafeAreaInsets();
  const [isExpanded, setIsExpanded] = useState(false);
  const [heights, setHeights] = useState<Record<string, number>>({});

  // A lone toast has nothing to expand; an empty queue drops stale measurements.
  useEffect(() => {
    if (toasts.length < 2) setIsExpanded(false);
    if (toasts.length === 0) setHeights((h) => (Object.keys(h).length ? {} : h));
  }, [toasts.length]);

  const onHeight = useCallback((id: string, h: number) => {
    setHeights((prev) => (prev[id] === h ? prev : { ...prev, [id]: h }));
  }, []);

  // Expanded rows stack by measured height so tall cards never overlap.
  let offset = 0;
  const rows = toasts.slice(0, MAX_VISIBLE).map((toast, i) => {
    const row = (
      <ToastItem
        key={toast.id}
        toast={toast}
        index={i}
        expandedY={offset}
        totalCount={toasts.length}
        isExpanded={isExpanded}
        onToggleExpand={() => setIsExpanded((prev) => !prev)}
        onHeight={onHeight}
        onDismiss={removeToast}
      />
    );
    offset += (heights[toast.id] ?? FALLBACK_HEIGHT) + EXPANDED_GAP;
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
