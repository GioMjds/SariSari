import { useCallback, useMemo } from 'react';
import { Keyboard } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Alert } from '@/utils';
import {
  useAbandonStocktake,
  useStocktakeCounts,
  useStocktakeSession,
} from '@/hooks/useStocktake';
import { useProductList } from '@/hooks/useProducts';
import type { Product } from '@/types/products.types';
import type { StocktakeCount } from '@/types/stocktake.types';
import { groupByCategory, type CountsMap } from './stocktakeSections';

const NO_PRODUCTS: Product[] = [];
const NO_COUNTS: StocktakeCount[] = [];

/** Data and actions for the stocktake count screen, so the route only renders. */
export function useStocktakeCount(id: string | undefined) {
  const router = useRouter();
  const { t } = useTranslation('stocktake');
  const sessionId = id ?? null;

  const sessionQuery = useStocktakeSession(sessionId);
  const countsQuery = useStocktakeCounts(sessionId);
  const productsQuery = useProductList();
  const { mutate: abandon } = useAbandonStocktake();

  const products = productsQuery.data ?? NO_PRODUCTS;
  const counts = countsQuery.data ?? NO_COUNTS;

  const countsMap = useMemo(() => {
    const map: CountsMap = {};
    for (const c of counts) map[c.productId] = c;
    return map;
  }, [counts]);

  const groups = useMemo(
    () => groupByCategory(products, t('uncategorized')),
    [products, t],
  );

  const totalProducts = products.length;
  const countedCount = counts.length;
  const progressPct =
    totalProducts > 0 ? Math.min(100, Math.round((countedCount / totalProducts) * 100)) : 0;

  const handleAbandon = useCallback(() => {
    if (!id) return;
    Alert.alert(t('abandonTitle'), '', [
      { text: t('cancel'), style: 'cancel' },
      {
        text: t('abandonConfirm'),
        style: 'destructive',
        onPress: () => abandon(id, { onSuccess: () => router.back() }),
      },
    ]);
  }, [abandon, id, router, t]);

  // Warn when items were skipped; they keep their current stock on commit.
  const handleFinish = useCallback(() => {
    if (!id) return;
    // Blur lands a moment later; its flush updates the cache and the mounted review re-renders with it.
    Keyboard.dismiss();
    const review = () => router.push(`/(edit-forms)/stocktake/${id}/review` as Href);
    const uncounted = totalProducts - countedCount;
    if (uncounted <= 0) return review();
    Alert.alert(t('uncountedTitle'), t('uncountedBody', { count: uncounted }), [
      { text: t('keepCounting'), style: 'cancel' },
      { text: t('finishReviewCta'), onPress: review },
    ]);
  }, [countedCount, id, router, t, totalProducts]);

  return {
    sessionId,
    isLoading: sessionQuery.isLoading || countsQuery.isLoading || productsQuery.isLoading,
    isOpen: sessionQuery.data?.status === 'in_progress',
    groups,
    countsMap,
    totalProducts,
    countedCount,
    progressPct,
    handleAbandon,
    handleFinish,
  };
}
