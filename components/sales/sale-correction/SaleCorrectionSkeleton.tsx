import { Skeleton } from '@/components/ui';
import { View } from 'react-native';

// Same card layout as the loaded form, so nothing jumps when the sale arrives.
export function SaleCorrectionSkeleton() {
  return (
    <View className="px-4 pt-4 gap-3">
      <Skeleton height={248} borderRadius={16} shimmer />
      <Skeleton height={200} borderRadius={16} shimmer />
      <Skeleton height={180} borderRadius={16} shimmer />
    </View>
  );
}
