import { useReducedMotion } from '@/hooks/useReducedMotion';
import { ICON_COLOR } from '@/lib/theme';
import { FontAwesome } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, Pressable, useWindowDimensions, View } from 'react-native';
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface ProofViewerProps {
  uri: string | null;
  onClose: () => void;
}

const MAX_SCALE = 5;
const DOUBLE_TAP_SCALE = 2.5;

/** Full-screen screenshot with pinch, drag and double-tap zoom. */
export function ProofViewer({ uri, onClose }: ProofViewerProps) {
  const { t } = useTranslation('eServices');
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const reducedMotion = useReducedMotion();
  const duration = reducedMotion ? 0 : 200;

  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const savedX = useSharedValue(0);
  const savedY = useSharedValue(0);

  useEffect(() => {
    if (uri) return;
    scale.value = 1;
    savedScale.value = 1;
    x.value = 0;
    y.value = 0;
    savedX.value = 0;
    savedY.value = 0;
  }, [uri, scale, savedScale, x, y, savedX, savedY]);

  const pinch = Gesture.Pinch()
    .onUpdate((e) => {
      scale.value = Math.min(MAX_SCALE, Math.max(1, savedScale.value * e.scale));
    })
    .onEnd(() => {
      savedScale.value = scale.value;
      if (scale.value <= 1) {
        x.value = withTiming(0, { duration });
        y.value = withTiming(0, { duration });
        savedX.value = 0;
        savedY.value = 0;
      }
    });

  const pan = Gesture.Pan()
    .onUpdate((e) => {
      if (scale.value <= 1) return;
      const maxX = ((scale.value - 1) * width) / 2;
      const maxY = ((scale.value - 1) * height) / 2;
      x.value = Math.min(maxX, Math.max(-maxX, savedX.value + e.translationX));
      y.value = Math.min(maxY, Math.max(-maxY, savedY.value + e.translationY));
    })
    .onEnd(() => {
      savedX.value = x.value;
      savedY.value = y.value;
    });

  const doubleTap = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd(() => {
      const zoomedIn = scale.value > 1;
      const next = zoomedIn ? 1 : DOUBLE_TAP_SCALE;
      scale.value = withTiming(next, { duration });
      savedScale.value = next;
      if (zoomedIn) {
        x.value = withTiming(0, { duration });
        y.value = withTiming(0, { duration });
        savedX.value = 0;
        savedY.value = 0;
      }
    });

  const gesture = Gesture.Race(doubleTap, Gesture.Simultaneous(pinch, pan));

  const imageStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: x.value },
      { translateY: y.value },
      { scale: scale.value },
    ],
  }));

  return (
    <Modal
      visible={uri !== null}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <GestureHandlerRootView style={{ flex: 1 }}>
        <View className="flex-1 bg-ink-900">
        <GestureDetector gesture={gesture}>
          <Animated.View style={[{ flex: 1 }, imageStyle]}>
            {uri ? (
              <Image
                source={{ uri }}
                contentFit="contain"
                accessibilityLabel={t('proofImageLabel')}
                style={{ flex: 1 }}
              />
            ) : null}
          </Animated.View>
        </GestureDetector>
        <Pressable
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={t('proofClose')}
          hitSlop={4}
          className="absolute right-3 w-12 h-12 rounded-pill items-center justify-center bg-ink-900/70 active:opacity-70"
          style={{ top: insets.top + 8 }}
        >
          <FontAwesome name="times" size={18} color={ICON_COLOR.paper} />
        </Pressable>
        </View>
      </GestureHandlerRootView>
    </Modal>
  );
}
