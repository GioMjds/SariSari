import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Skeleton } from '@/components/ui/Skeleton';

interface StocktakeListSkeletonProps {
  variant: 'count' | 'review';
}

// Body-only placeholder; the real header and footer render around it so nothing shifts on load.
export function StocktakeListSkeleton({ variant }: StocktakeListSkeletonProps) {
  const { t } = useTranslation('common');
  return (
    <View
      className="flex-1 p-4"
      accessibilityRole="progressbar"
      accessibilityLabel={t('loading')}
      importantForAccessibility="no-hide-descendants"
    >
      {variant === 'count' ? <CountBody /> : <ReviewBody />}
    </View>
  );
}

function CountBody() {
  return (
    <>
      {/* Category header (matches StocktakeCategoryHeader) */}
      <View className="min-h-[52px] px-3 py-2 rounded-xl border border-paper-300 bg-paper-100 flex-row items-center gap-x-3 mt-2 mb-2">
        <Skeleton width={16} height={16} circle />
        <View className="flex-1 gap-y-1.5">
          <Skeleton width="40%" height={14} />
          <Skeleton width="25%" height={10} />
        </View>
      </View>
      {Array.from({ length: 4 }).map((_, i) => (
        <View key={i} className="bg-paper-50 rounded-xl border border-paper-300 mb-2 flex-row overflow-hidden">
          <View className="w-1 bg-paper-300" />
          <View className="flex-1 p-3 gap-y-3">
            <View className="flex-row items-start gap-x-2">
              <View className="flex-1 gap-y-1.5">
                <Skeleton width="70%" height={16} />
                <Skeleton width="40%" height={12} />
              </View>
              <Skeleton width={72} height={22} borderRadius={11} />
            </View>
            <View className="flex-row items-center gap-x-2">
              <View className="flex-1">
                <Skeleton width="100%" height={48} borderRadius={8} />
              </View>
              <Skeleton width={162} height={48} borderRadius={8} />
            </View>
          </View>
        </View>
      ))}
    </>
  );
}

function ReviewBody() {
  return (
    <>
      {/* Summary card (matches StocktakeVarianceSummary) */}
      <View className="bg-paper-50 rounded-2xl p-4 border border-paper-300 gap-y-3 mb-4">
        <Skeleton width="30%" height={12} />
        <Skeleton width="50%" height={30} />
        <View className="flex-row gap-x-2">
          <View className="flex-1 bg-paper-100 rounded-xl p-3 gap-y-1.5">
            <Skeleton width="50%" height={10} />
            <Skeleton width="70%" height={16} />
          </View>
          <View className="flex-1 bg-paper-100 rounded-xl p-3 gap-y-1.5">
            <Skeleton width="50%" height={10} />
            <Skeleton width="70%" height={16} />
          </View>
        </View>
        <Skeleton width="100%" height={6} borderRadius={3} />
      </View>
      {Array.from({ length: 2 }).map((_, i) => (
        <View key={i} className="bg-paper-50 rounded-xl p-3 border border-paper-300 gap-y-3 mb-2">
          <View className="flex-row items-start justify-between gap-x-2">
            <View className="flex-1 gap-y-1.5">
              <Skeleton width="65%" height={16} />
              <Skeleton width="80%" height={12} />
            </View>
            <View className="items-end gap-y-1.5">
              <Skeleton width={60} height={12} />
              <Skeleton width={50} height={14} />
            </View>
          </View>
          <View className="flex-row flex-wrap gap-1 border-t border-paper-300 pt-3">
            {Array.from({ length: 4 }).map((__, j) => (
              <Skeleton key={j} width={96} height={44} borderRadius={8} />
            ))}
          </View>
        </View>
      ))}
    </>
  );
}
