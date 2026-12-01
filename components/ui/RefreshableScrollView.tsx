import { ComponentProps, ComponentType, ReactNode, Ref } from 'react';
import { Platform, ScrollViewProps, StyleProp, ViewStyle } from 'react-native';
import {
  GestureDetector,
  ScrollView as RNGHScrollView,
} from 'react-native-gesture-handler';
import Animated from 'react-native-reanimated';
import { PullToRefreshHeader } from './LoadingBar';
import { usePullToRefresh } from './usePullToRefresh';

const AnimatedRNGHScrollView = Animated.createAnimatedComponent(RNGHScrollView);

// Reanimated's prop types clash with RN's under exactOptionalPropertyTypes (id, hitSlop), so cast the spread.
type AnimatedScrollViewProps = Omit<
  ComponentProps<typeof AnimatedRNGHScrollView>,
  'key'
>;

interface RefreshableScrollViewProps extends ScrollViewProps {
  isRefreshing: boolean;
  onRefresh: () => void | Promise<void>;
  refreshThreshold?: number;
  children: ReactNode;
  contentContainerStyle?: StyleProp<ViewStyle>;
  className?: string;
  /** Swap the inner scroll view, e.g. KeyboardAwareScrollView. Extra props pass through to it. */
  ScrollComponent?: ComponentType<any>;
  /** React 19 ref prop: the underlying scroll view, for scrollTo and measuring. */
  ref?: Ref<any>;
  [extra: string]: unknown;
}

export function RefreshableScrollView({
  isRefreshing,
  onRefresh,
  refreshThreshold = 80,
  children,
  className = '',
  contentContainerStyle,
  ScrollComponent,
  onScroll,
  ref,
  ...scrollViewProps
}: RefreshableScrollViewProps) {
  const { panGesture, virtualScrollY, handleScroll } = usePullToRefresh({
    isRefreshing,
    onRefresh,
    refreshThreshold,
    onScroll,
  });
  const Scroll: ComponentType<any> =
    ScrollComponent ?? (AnimatedRNGHScrollView as ComponentType<any>);

  return (
    <GestureDetector gesture={panGesture}>
      <Animated.View className={`flex-1 ${className}`}>
        <PullToRefreshHeader
          isRefreshing={isRefreshing}
          scrollY={virtualScrollY}
          refreshThreshold={refreshThreshold}
        />
        <Scroll
          {...(scrollViewProps as AnimatedScrollViewProps)}
          ref={ref}
          onScroll={handleScroll}
          scrollEventThrottle={16}
          contentContainerStyle={contentContainerStyle}
          bounces={false}
          overScrollMode={Platform.OS === 'android' ? 'never' : 'auto'}
        >
          {children}
        </Scroll>
      </Animated.View>
    </GestureDetector>
  );
}
