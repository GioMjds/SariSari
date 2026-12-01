import { View } from 'react-native';
import { Skeleton } from '@/components/ui';

/** Mirrors CorrectionCard geometry so the list does not jump when data lands. */
export function CorrectionCardSkeleton() {
  return (
    <View className="bg-paper-50 rounded-2xl border border-ink-100 p-4 mb-3">
      <View className="flex-row items-center justify-between">
        <Skeleton width={72} height={22} borderRadius={999} />
        <Skeleton width={110} height={12} />
      </View>
      <View className="flex-row items-center justify-between mt-3">
        <View className="gap-2">
          <Skeleton width={110} height={16} />
          <Skeleton width={150} height={14} />
        </View>
        <Skeleton width={70} height={18} />
      </View>
      <View className="mt-3 pt-3 border-t border-ink-100 gap-2">
        <Skeleton width="70%" height={12} />
        <Skeleton width="55%" height={12} />
      </View>
    </View>
  );
}
