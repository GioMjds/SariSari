import { useMutation, useQuery } from '@tanstack/react-query';
import { getMonthlySales } from '@/database/reports';
import { listPermits } from '@/database/storePermits';
import {
  fillMonths,
  rangeBounds,
  type MonthlySales,
  type MonthRange,
} from '@/lib/salesExport';
import { shareSalesExportPdf } from '@/lib/salesExportPdf';

export const useMonthlySales = (range: MonthRange) =>
  useQuery({
    queryKey: ['monthly-sales', range.start, range.end],
    queryFn: async () => {
      const { from, to } = rangeBounds(range);
      return fillMonths(await getMonthlySales(from, to), range);
    },
  });

export const useShareSalesExport = () =>
  useMutation({
    mutationFn: async (v: { storeName: string; rows: MonthlySales[] }) =>
      shareSalesExportPdf({ ...v, permits: await listPermits() }),
  });
