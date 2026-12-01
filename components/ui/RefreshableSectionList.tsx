import { useCallback } from 'react';
import {
  Platform,
  RefreshControl,
  SectionList,
  SectionListProps,
  View,
} from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import { PullToRefreshHeader } from './LoadingBar';
import { usePullToRefresh } from './usePullToRefresh';

type RefreshableSectionListProps<ItemT, SectionT> = Omit<
  SectionListProps<ItemT, SectionT>,
  'onRefresh' | 'refreshing' | 'refreshControl'
> & {
  isRefreshing: boolean;
  onRefresh: () => void | Promise<void>;
  refreshThreshold?: number;
};

/** SectionList with the app's pull-to-refresh header on Android; iOS keeps the native control. */
export function RefreshableSectionList<ItemT, SectionT = unknown>({
  isRefreshing,
  onRefresh,
  refreshThreshold = 80,
  onScroll,
  ...rest
}: RefreshableSectionListProps<ItemT, SectionT>) {
  const { panGesture, virtualScrollY, handleScroll } = usePullToRefresh({
    isRefreshing,
    onRefresh,
    refreshThreshold,
    onScroll,
  });
  const triggerRefresh = useCallback(() => {
    void onRefresh();
  }, [onRefresh]);

  if (Platform.OS === 'ios') {
    return (
      <SectionList
        {...rest}
        onScroll={onScroll}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={triggerRefresh}
            tintColor="#623418"
          />
        }
      />
    );
  }

  return (
    <GestureDetector gesture={panGesture}>
      <View className="flex-1">
        <PullToRefreshHeader
          isRefreshing={isRefreshing}
          scrollY={virtualScrollY}
          refreshThreshold={refreshThreshold}
        />
        <SectionList
          {...rest}
          onScroll={handleScroll}
          scrollEventThrottle={16}
          bounces={false}
          overScrollMode="never"
        />
      </View>
    </GestureDetector>
  );
}
