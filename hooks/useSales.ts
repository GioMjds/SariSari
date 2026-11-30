import {
  deleteSale,
  getAllSales,
  getRecentSales,
  getSale,
  getSaleItems,
  getSalesByDateRange,
  getTodayStats,
  getSaleStatsBetween,
  hasSales,
  insertSale,
  voidSale,
  refundSale,
  correctSalePrice,
} from '@/database/sales';
import { getCorrectionsForSale } from '@/database/corrections';
import { perfMark } from '@/configs/sqlite';
import {
  GetSalesByDateRangeParams,
  InsertSaleParams,
} from '@/types/sales.types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { invalidateProductDependencies } from './useProducts';

export const salesKeys = {
  all: ['sales'] as const,
  hasAny: ['sales', 'has-any'] as const,
  byId: (id: number) => [...salesKeys.all, id] as const,
  byDateRange: (startDate: string, endDate: string) =>
    [...salesKeys.all, 'by-date', startDate, endDate] as const,
  salesStats: ['sales-stats'] as const,
  saleItems: (saleId: number) => [...salesKeys.all, 'items', saleId] as const,
  product: (productId: number) =>
    [...salesKeys.all, 'product', productId] as const,
  creditTransactions: ['credit-transactions'] as const,
  customers: ['customers'] as const,
  creditKpis: ['credit-kpis'] as const,
};

export function useGetSale(id: number) {
  return useQuery({
    queryKey: salesKeys.byId(id),
    queryFn: () => getSale(id),
  });
}

// sales-stats, inventory and every ['sales', ...] key (by id, items, recent) are covered by the two prefix calls below.
export const invalidateSaleDependencies = (
  queryClient: ReturnType<typeof useQueryClient>,
  affectsCredit = true,
) => {
  perfMark('invalidateSaleDependencies');
  invalidateProductDependencies(queryClient);
  queryClient.invalidateQueries({ queryKey: salesKeys.all });
  // Customers and credit KPIs read only credit_transactions and payments, so a cash sale leaves them unchanged.
  if (affectsCredit) {
    queryClient.invalidateQueries({ queryKey: salesKeys.creditTransactions });
    queryClient.invalidateQueries({ queryKey: salesKeys.customers });
    queryClient.invalidateQueries({ queryKey: salesKeys.creditKpis });
  }
  queryClient.invalidateQueries({ queryKey: ['sale-corrections'] });
};

export function useDeleteSale() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => deleteSale(id),
    onSuccess: () => {
      invalidateSaleDependencies(queryClient);
    },
  });
}

export function useVoidSale() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (args: {
      saleId: number;
      actorUser: string;
      witnessUser: string | null;
      reasonCode: string;
      note?: string;
    }) =>
      voidSale(args.saleId, {
        actorUser: args.actorUser,
        witnessUser: args.witnessUser,
        reasonCode: args.reasonCode,
        note: args.note,
      }),
    onSuccess: () => {
      invalidateSaleDependencies(queryClient);
    },
  });
}

export function useRefundSale() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (args: {
      saleId: number;
      actorUser: string;
      witnessUser: string | null;
      reasonCode: 'returned_damaged' | 'returned_other';
      note?: string;
    }) =>
      refundSale(args.saleId, {
        actorUser: args.actorUser,
        witnessUser: args.witnessUser,
        reasonCode: args.reasonCode,
        note: args.note,
      }),
    onSuccess: () => {
      invalidateSaleDependencies(queryClient);
    },
  });
}

export function useCorrectSalePrice() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (args: {
      saleId: number;
      actorUser: string;
      witnessUser: string | null;
      reasonCode: string;
      note?: string;
      priceChanges: { saleItemId: number; newPrice: number }[];
    }) =>
      correctSalePrice(args.saleId, {
        actorUser: args.actorUser,
        witnessUser: args.witnessUser,
        reasonCode: args.reasonCode,
        note: args.note,
        priceChanges: args.priceChanges,
      }),
    onSuccess: () => {
      invalidateSaleDependencies(queryClient);
    },
  });
}

export function useSaleCorrections(saleId: number | null) {
  return useQuery({
    enabled: saleId !== null,
    queryKey: ['sale-corrections', 'by-sale', saleId],
    queryFn: () => getCorrectionsForSale(saleId!),
  });
}

export function useRecentSales(limit: number, subscribed = true) {
  return useQuery({
    queryKey: salesKeys.byDateRange('recent', limit.toString()),
    queryFn: () => getRecentSales(limit),
    subscribed,
  });
}

export function useHasSales() {
  return useQuery({
    queryKey: salesKeys.hasAny,
    queryFn: () => hasSales(),
  });
}

export function useGetSaleItems(saleId: number) {
  return useQuery({
    queryKey: salesKeys.saleItems(saleId),
    queryFn: () => getSaleItems(saleId),
  });
}

export function useGetSalesByDateRange(params: GetSalesByDateRangeParams) {
  return useQuery({
    queryKey: salesKeys.byDateRange(params.startDate, params.endDate),
    queryFn: () => getSalesByDateRange(params.startDate, params.endDate),
    enabled: !!params.startDate && !!params.endDate,
  });
}

export function useTodayStats() {
  return useQuery({
    queryKey: salesKeys.salesStats,
    queryFn: () => getTodayStats(),
  });
}

// Midnight to this time yesterday, so mid-day "vs yesterday" compares like with like.
export function useYesterdaySoFarStats(subscribed = true) {
  return useQuery({
    queryKey: [...salesKeys.salesStats, 'yesterday-so-far'],
    queryFn: () => {
      const end = new Date();
      end.setDate(end.getDate() - 1);
      const start = new Date(end);
      start.setHours(0, 0, 0, 0);
      return getSaleStatsBetween(start, end);
    },
    subscribed,
  });
}

/** Record a sale without subscribing to any sales query. */
export function useInsertSale() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      items,
      payment_type,
      customer_name,
      customer_credit_id,
      overrideReasonCode,
      overrideReasonNote,
      due_date,
    }: InsertSaleParams) =>
      insertSale(
        items,
        payment_type,
        customer_name,
        customer_credit_id,
        overrideReasonCode,
        overrideReasonNote,
        due_date,
      ),
    onSuccess: (_id, vars) => {
      invalidateSaleDependencies(queryClient, vars.payment_type === 'credit');
      // Prefix keys, since credit screens key by route string id, not number.
      if (vars.payment_type === 'credit') {
        for (const key of [
          'customer',
          'customer-details',
          'credit-history',
          'customer-credit-summary',
          'collection-queue',
        ]) {
          queryClient.invalidateQueries({ queryKey: [key] });
        }
      }
    },
  });
}

export function useAllSales(subscribed = true) {
  return useQuery({
    queryKey: salesKeys.all,
    queryFn: () => getAllSales(),
    subscribed,
  });
}

export function useSales() {
  const getTodayStatsQuery = useTodayStats();
  const getAllSalesQuery = useAllSales();

  const insertSaleMutation = useInsertSale();

  const deleteSaleMutation = useDeleteSale();
  const voidSaleMutation = useVoidSale();
  const refundSaleMutation = useRefundSale();
  const correctSalePriceMutation = useCorrectSalePrice();

  return {
    // Queries
    getTodayStatsQuery,
    getAllSalesQuery,

    // Mutations
    insertSaleMutation,
    deleteSaleMutation,
    voidSaleMutation,
    refundSaleMutation,
    correctSalePriceMutation,
  };
}
