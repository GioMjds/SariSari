import {
  ForwardedRef,
  forwardRef,
  useCallback,
  useEffect,
  useRef,
} from 'react';
import {
  FlatList,
  FlatListProps,
  Platform,
  RefreshControl,
  StyleProp,
  View,
  ViewStyle,
} from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated from 'react-native-reanimated';
import { PullToRefreshHeader } from './LoadingBar';
import { usePullToRefresh } from './usePullToRefresh';

type RefreshableFlatListProps<T> = Omit<
  FlatListProps<T>,
  'onRefresh' | 'refreshing' | 'refreshControl'
> & {
  isRefreshing: boolean;
  onRefresh: () => void | Promise<void>;
  refreshThreshold?: number;
  contentContainerStyle?: StyleProp<ViewStyle>;
  className?: string;
};

function RefreshableFlatListInner<T>(
  props: RefreshableFlatListProps<T>,
  ref: ForwardedRef<FlatList<T>>,
) {
  const {
    isRefreshing,
    onRefresh,
    refreshThreshold = 80,
    className = '',
    contentContainerStyle,
    ListHeaderComponent,
    onScroll,
    ...rest
  } = props;

  const flatListRef = useRef<FlatList<T>>(null);

  useEffect(() => {
    if (typeof ref === 'function') ref(flatListRef.current);
    else if (ref) (ref as any).current = flatListRef.current;
  }, [ref]);

  const { panGesture, virtualScrollY, handleScroll } = usePullToRefresh({
    isRefreshing,
    onRefresh,
    refreshThreshold,
    onScroll,
  });
  const triggerRefresh = useCallback(() => {
    void onRefresh();
  }, [onRefresh]);

  const AnimatedFlatList = Animated.FlatList as any;

  // iOS keeps its native rubber-band and refresh control; the custom pull header is Android-only.
  if (Platform.OS === 'ios') {
    return (
      <View className={`flex-1 ${className}`}>
        <FlatList
          {...rest}
          ref={flatListRef}
          onScroll={onScroll}
          contentContainerStyle={contentContainerStyle}
          ListHeaderComponent={ListHeaderComponent}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={triggerRefresh}
              tintColor="#623418"
            />
          }
        />
      </View>
    );
  }

  return (
    <GestureDetector gesture={panGesture}>
      <View className={`flex-1 ${className}`}>
        <PullToRefreshHeader
          isRefreshing={isRefreshing}
          scrollY={virtualScrollY}
          refreshThreshold={refreshThreshold}
        />
        <AnimatedFlatList
          {...rest}
          ref={flatListRef}
          onScroll={handleScroll}
          scrollEventThrottle={16}
          contentContainerStyle={contentContainerStyle}
          bounces={false}
          overScrollMode={Platform.OS === 'android' ? 'never' : 'auto'}
          ListHeaderComponent={ListHeaderComponent}
        />
      </View>
    </GestureDetector>
  );
}

/**
 * Generic wrapper — usage is `RefreshableFlatList<SaleWithItems>`.
 * `forwardRef` preserves the standard `FlatList` ref contract.
 */
export const RefreshableFlatList = forwardRef(RefreshableFlatListInner) as <T>(
  props: RefreshableFlatListProps<T> & { ref?: ForwardedRef<FlatList<T>> },
) => ReturnType<typeof RefreshableFlatListInner>;
