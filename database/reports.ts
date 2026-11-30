import {
  AgingBucket,
  ProductSalesSplit,
  CreditsOverview,
  DateRange,
  InventoryMovement,
  InventoryValue,
  ReportInsight,
  ReportKPIs,
  SalesBreakdown,
  SalesDataPoint,
  StockItem,
  TopSellingProduct,
} from '@/types/reports.types';
import type { MonthlySales } from '@/lib/salesExport';
import { endOfDay, format, startOfDay } from 'date-fns';
import { db } from '../configs/sqlite';
import { formatCurrency } from '@/utils';

// ==================== DATE HELPERS ====================

export const formatDateForSQL = (date: Date): string => {
  // Use ISO string so it matches timestamps inserted with `toISOString()`
  // This ensures string comparisons in SQLite are consistent.
  return date.toISOString();
};

// ==================== KPI FUNCTIONS ====================

/**
 * Reports are scoped to factual local data:
 *  - Total sales, cash/credit split, collections, low/out counts, and stock
 *    value are always derivable from the local DB.
 *  - Profit and COGS are returned with a `coverage` field that says how many
 *    sold items had a recorded cost_price. When coverage is 0 we render the
 *    metric as "unavailable" instead of zero — the plan is explicit that
 *    missing cost data must NOT show up as zero profit.
 */
export const getReportKPIs = async (
  dateRange: DateRange,
): Promise<ReportKPIs> => {
  const startDate = formatDateForSQL(startOfDay(dateRange.startDate));
  // No endOfDay here: callers already pass day ends, and the previous-period window stops mid-day.
  const endDate = formatDateForSQL(dateRange.endDate);

  // business_date is the local day, so a UTC date here would pull in the previous day's gastos.
  const startDateStr = format(dateRange.startDate, 'yyyy-MM-dd');
  const endDateStr = format(dateRange.endDate, 'yyyy-MM-dd');

  const [
    salesResult,
    salesMetricsResult,
    creditsIssuedResult,
    creditsCollectedResult,
    financialTotalsResult,
  ] = await Promise.all([
    db.getFirstAsync<{ total: number; cash_total: number }>(
      `SELECT
         COALESCE(SUM(total), 0) as total,
         COALESCE(SUM(CASE WHEN payment_type = 'cash' THEN total ELSE 0 END), 0) as cash_total
       FROM sales
       WHERE timestamp BETWEEN ? AND ?
         AND cancelled_at IS NULL`,
      [startDate, endDate],
    ),
    db.getFirstAsync<{
      cogs: number;
      revenue: number;
      coverage_units: number;
      total_units: number;
    }>(
      `SELECT
         COALESCE(SUM(COALESCE(si.sold_unit_qty, si.quantity) * si.cost_price), 0) as cogs,
         COALESCE(SUM(COALESCE(si.sold_unit_qty, si.quantity) * si.price), 0) as revenue,
         COALESCE(SUM(CASE WHEN si.cost_price IS NOT NULL THEN COALESCE(si.sold_unit_qty, si.quantity) ELSE 0 END), 0) as coverage_units,
         COALESCE(SUM(COALESCE(si.sold_unit_qty, si.quantity)), 0) as total_units
       FROM sale_items si
       JOIN sales s ON si.sale_id = s.id
       WHERE s.timestamp BETWEEN ? AND ?
         AND s.cancelled_at IS NULL`,
      [startDate, endDate],
    ),
    db.getFirstAsync<{ total: number }>(
      `SELECT COALESCE(SUM(amount), 0) as total
       FROM credit_transactions
       WHERE datetime(date) BETWEEN datetime(?) AND datetime(?)`,
      [startDate, endDate],
    ),
    db.getFirstAsync<{ total: number }>(
      `SELECT COALESCE(SUM(amount), 0) as total
       FROM payments
       WHERE datetime(date) BETWEEN datetime(?) AND datetime(?)`,
      [startDate, endDate],
    ),
    db.getFirstAsync<{ paid_expenses: number; owner_drawings: number }>(
      `SELECT
         COALESCE(SUM(CASE WHEN entry_type = 'expense' THEN amount ELSE 0 END), 0) as paid_expenses,
         COALESCE(SUM(CASE WHEN entry_type = 'owner_drawing' THEN amount ELSE 0 END), 0) as owner_drawings
       FROM financial_entries
       WHERE business_date BETWEEN ? AND ?`,
      [startDateStr, endDateStr],
    ),
  ]);

  const coverageUnits = salesMetricsResult?.coverage_units ?? 0;
  const totalUnits = salesMetricsResult?.total_units ?? 0;
  const hasFullCostCoverage = totalUnits === 0 || coverageUnits === totalUnits;
  const profitCoverage = totalUnits > 0 ? coverageUnits / totalUnits : null;

  const paidExpenses = financialTotalsResult?.paid_expenses ?? 0;
  const ownerDrawings = financialTotalsResult?.owner_drawings ?? 0;
  // Profit counts utang (goods left the shelf); "sales" counts cash only.
  const revenue = salesResult?.total ?? 0;
  const cashSales = salesResult?.cash_total ?? 0;
  const cogs = salesMetricsResult?.cogs ?? 0;

  let grossProfit: number | null = null;
  let operatingProfit: number | null = null;

  if (totalUnits === 0) {
    grossProfit = 0;
    operatingProfit = 0 - paidExpenses;
  } else if (hasFullCostCoverage) {
    grossProfit = revenue - cogs;
    operatingProfit = grossProfit - paidExpenses;
  }

  const marginPercent =
    operatingProfit === null || revenue <= 0
      ? null
      : (operatingProfit / revenue) * 100;

  return {
    totalSales: cashSales,
    utangSales: revenue - cashSales,
    totalProfit: operatingProfit,
    grossProfit,
    operatingProfit,
    paidExpenses,
    ownerDrawings,
    totalCreditsIssued: creditsIssuedResult?.total || 0,
    totalCreditsCollected: creditsCollectedResult?.total || 0,
    totalExpenses: paidExpenses,
    inventoryCostOut: cogs,
    profitCoverage,
    marginPercent,
  };
};

// ==================== SALES REPORTS ====================

export const getSalesOverTime = async (
  dateRange: DateRange,
): Promise<SalesDataPoint[]> => {
  const startDate = formatDateForSQL(startOfDay(dateRange.startDate));
  const endDate = formatDateForSQL(endOfDay(dateRange.endDate));

  // Amount is always factual. Profit on the per-day trend is computed only
  // from items with a cost_price, so empty cost coverage simply leaves the
  // profit column at 0 — the dashboard renders those days as "no cost data".
  const results = await db.getAllAsync<{
    date: string;
    amount: number;
    profit: number;
  }>(
    `WITH filtered_sales AS (
       SELECT id, total, payment_type, timestamp
       FROM sales
       WHERE timestamp BETWEEN ? AND ?
         AND cancelled_at IS NULL
     ),
     sale_profits AS (
       SELECT
         si.sale_id,
         SUM(COALESCE(si.sold_unit_qty, si.quantity) * (si.price - COALESCE(si.cost_price, p.cost_price))) as profit
       FROM sale_items si
       LEFT JOIN products p ON si.product_id = p.id
       WHERE COALESCE(si.cost_price, p.cost_price) IS NOT NULL
         AND si.sale_id IN (SELECT id FROM filtered_sales)
       GROUP BY si.sale_id
     )
     SELECT
       date(fs.timestamp, 'localtime') as date,
       COALESCE(SUM(CASE WHEN fs.payment_type = 'cash' THEN fs.total ELSE 0 END), 0) as amount,
       COALESCE(SUM(sp.profit), 0) as profit
     FROM filtered_sales fs
     LEFT JOIN sale_profits sp ON fs.id = sp.sale_id
     GROUP BY date(fs.timestamp, 'localtime')
     ORDER BY date ASC`,
    [startDate, endDate],
  );

  return results;
};

/** Cash sales per local calendar month; utang is not a sale, so credit checkouts are left out. */
export const getMonthlySales = async (
  from: Date,
  to: Date,
): Promise<MonthlySales[]> =>
  db.getAllAsync<MonthlySales>(
    `SELECT
       strftime('%Y-%m', timestamp, 'localtime') as month,
       COALESCE(SUM(total), 0) as total,
       COUNT(*) as count
     FROM sales
     WHERE timestamp BETWEEN ? AND ?
       AND cancelled_at IS NULL
       AND payment_type = 'cash'
     GROUP BY month
     ORDER BY month ASC`,
    [formatDateForSQL(from), formatDateForSQL(to)],
  );

export const getTopSellingProducts = async (
  dateRange: DateRange,
  limit: number = 10,
): Promise<TopSellingProduct[]> => {
  const startDate = formatDateForSQL(startOfDay(dateRange.startDate));
  const endDate = formatDateForSQL(endOfDay(dateRange.endDate));

  // Merged top-selling and fast-moving products into one query.
  // It returns units sold, revenue, profit, as well as stock details (quantity, price, cost).
  const results = await db.getAllAsync<TopSellingProduct>(
    `WITH sales_in_range AS (
       SELECT id FROM sales WHERE timestamp BETWEEN ? AND ? AND cancelled_at IS NULL
     ),
     product_sales AS (
       SELECT
         si.product_id,
         SUM(COALESCE(si.sold_unit_qty, si.quantity)) as unitsSold,
         SUM(COALESCE(si.sold_unit_qty, si.quantity) * si.price) as revenue,
         SUM(COALESCE(si.sold_unit_qty, si.quantity) * (si.price - COALESCE(si.cost_price, p.cost_price))) as profit
       FROM sale_items si
       LEFT JOIN products p ON si.product_id = p.id
       WHERE si.sale_id IN (SELECT id FROM sales_in_range)
       GROUP BY si.product_id
     )
     SELECT
       p.id,
       p.name,
       p.quantity,
       p.price as sellingPrice,
       p.cost_price as costPrice,
       'fast' as velocity,
       COALESCE(ps.unitsSold, 0) as unitsSold,
       COALESCE(ps.revenue, 0) as revenue,
       COALESCE(ps.profit, 0) as profit
     FROM products p
     JOIN product_sales ps ON p.id = ps.product_id
     ORDER BY unitsSold DESC
     LIMIT ?`,
    [startDate, endDate, limit],
  );

  return results;
};

export const getRecentProductSales = async (
  days: number = 28,
): Promise<ProductSalesSplit[]> => {
  const since = new Date();
  since.setDate(since.getDate() - days);

  // quantity holds pieces deducted; revenue uses the sold unit count times its price.
  return db.getAllAsync<ProductSalesSplit>(
    `SELECT
       si.product_id as productId,
       SUM(CASE WHEN s.payment_type = 'cash' THEN si.quantity ELSE 0 END) as cashUnits,
       SUM(CASE WHEN s.payment_type = 'cash' THEN COALESCE(si.sold_unit_qty, si.quantity) * si.price ELSE 0 END) as cashRevenue,
       SUM(CASE WHEN s.payment_type = 'credit' THEN si.quantity ELSE 0 END) as utangUnits
     FROM sale_items si
     JOIN sales s ON s.id = si.sale_id
     WHERE s.cancelled_at IS NULL AND s.timestamp >= ?
     GROUP BY si.product_id`,
    [formatDateForSQL(startOfDay(since))],
  );
};

export const getSalesBreakdown = async (
  dateRange: DateRange,
): Promise<SalesBreakdown> => {
  const startDate = formatDateForSQL(startOfDay(dateRange.startDate));
  const endDate = formatDateForSQL(endOfDay(dateRange.endDate));

  const breakdown = await db.getFirstAsync<{
    cashSales: number;
    creditSales: number;
    totalTransactions: number;
    totalAmount: number;
  }>(
    `SELECT
       COALESCE(SUM(CASE WHEN payment_type = 'cash' THEN total ELSE 0 END), 0) as cashSales,
       COALESCE(SUM(CASE WHEN payment_type = 'credit' THEN total ELSE 0 END), 0) as creditSales,
       COUNT(*) as totalTransactions,
       COALESCE(SUM(total), 0) as totalAmount
     FROM sales
     WHERE timestamp BETWEEN ? AND ?
       AND cancelled_at IS NULL`,
    [startDate, endDate],
  );

  return {
    cashSales: breakdown?.cashSales || 0,
    creditSales: breakdown?.creditSales || 0,
    totalTransactions: breakdown?.totalTransactions || 0,
    averageTransactionValue:
      breakdown?.totalTransactions && breakdown.totalTransactions > 0
        ? breakdown.totalAmount / breakdown.totalTransactions
        : 0,
  };
};

// ==================== INVENTORY REPORTS ====================

export const getInventoryMovement = async (
  dateRange: DateRange,
): Promise<InventoryMovement> => {
  const startDate = formatDateForSQL(startOfDay(dateRange.startDate));
  const endDate = formatDateForSQL(endOfDay(dateRange.endDate));

  // Sold-units total and the low/out-of-stock counts are unrelated reads, so
  // fetch all three together.
  const [itemsSoldResult, lowStockResult, outOfStockResult] = await Promise.all(
    [
      db.getFirstAsync<{ total: number }>(
        `SELECT COALESCE(SUM(COALESCE(si.sold_unit_qty, si.quantity)), 0) as total
         FROM sale_items si
         JOIN sales s ON si.sale_id = s.id
         WHERE s.timestamp BETWEEN ? AND ?
           AND s.cancelled_at IS NULL`,
        [startDate, endDate],
      ),
      // Factual low/out counts, these are unconditional and don't need cost data.
      db.getFirstAsync<{ count: number }>(
        `SELECT COUNT(*) as count FROM products WHERE quantity > 0 AND quantity <= 10`,
      ),
      db.getFirstAsync<{ count: number }>(
        `SELECT COUNT(*) as count FROM products WHERE quantity = 0`,
      ),
    ],
  );

  return {
    itemsSold: itemsSoldResult?.total || 0,
    lowStockCount: lowStockResult?.count || 0,
    outOfStockCount: outOfStockResult?.count || 0,
  };
};

export const getLowStockItems = async (
  threshold: number = 10,
): Promise<StockItem[]> => {
  const results = await db.getAllAsync<StockItem>(
    `SELECT
       id,
       name,
       quantity,
       price as sellingPrice,
       cost_price as costPrice
     FROM products
     WHERE quantity > 0 AND quantity <= ?
     ORDER BY quantity ASC`,
    [threshold],
  );

  return results;
};

export const getOutOfStockItems = async (): Promise<StockItem[]> => {
  const results = await db.getAllAsync<StockItem>(
    `SELECT
       id,
       name,
       quantity,
       price as sellingPrice,
       cost_price as costPrice
     FROM products
     WHERE quantity = 0
     ORDER BY name ASC`,
  );

  return results;
};

export const getInventoryValue = async (): Promise<InventoryValue> => {
  // Factual: potential sales value is always computable. Current stock cost
  // is only available where cost_price is set; we report a `coverage` so
  // the UI can warn the owner that the cost-side number is partial.
  const result = await db.getFirstAsync<{
    currentStockValue: number;
    potentialSalesValue: number;
    costCoverageCount: number;
    totalStockCount: number;
  }>(
    `SELECT
       COALESCE(SUM(CASE WHEN cost_price IS NOT NULL THEN quantity * cost_price ELSE 0 END), 0) as currentStockValue,
       COALESCE(SUM(quantity * price), 0) as potentialSalesValue,
       COALESCE(SUM(CASE WHEN cost_price IS NOT NULL THEN 1 ELSE 0 END), 0) as costCoverageCount,
       COUNT(*) as totalStockCount
     FROM products p
     WHERE quantity > 0`,
  );

  const costCoverageCount = result?.costCoverageCount ?? 0;
  const totalStockCount = result?.totalStockCount ?? 0;
  return {
    currentStockValue: result?.currentStockValue || 0,
    potentialSalesValue: result?.potentialSalesValue || 0,
    costCoverage:
      totalStockCount > 0 ? costCoverageCount / totalStockCount : null,
  };
};

export const getSlowMovingProducts = async (
  dateRange: DateRange,
  limit: number = 10,
): Promise<StockItem[]> => {
  const startDate = formatDateForSQL(startOfDay(dateRange.startDate));
  const endDate = formatDateForSQL(endOfDay(dateRange.endDate));

  const results = await db.getAllAsync<StockItem>(
    `WITH sales_in_range AS (
       SELECT id FROM sales WHERE timestamp BETWEEN ? AND ? AND cancelled_at IS NULL
     ),
     product_sales AS (
       SELECT product_id, SUM(COALESCE(sold_unit_qty, quantity)) as quantity_sold
       FROM sale_items
       WHERE sale_id IN (SELECT id FROM sales_in_range)
       GROUP BY product_id
     )
     SELECT
       p.id,
       p.name,
       p.quantity,
       p.price as sellingPrice,
       p.cost_price as costPrice,
       'slow' as velocity
     FROM products p
     LEFT JOIN product_sales ps ON p.id = ps.product_id
     WHERE p.quantity > 0
     ORDER BY COALESCE(ps.quantity_sold, 0) ASC
     LIMIT ?`,
    [startDate, endDate, limit],
  );

  return results;
};

// ==================== CREDITS REPORTS ====================

export const getCreditsOverview = async (
  dateRange: DateRange,
): Promise<CreditsOverview> => {
  const startDate = formatDateForSQL(startOfDay(dateRange.startDate));
  const endDate = formatDateForSQL(endOfDay(dateRange.endDate));

  // Issued/collected (date-scoped) and outstanding/active-accounts
  // (all-time) are four independent reads, so fetch them concurrently.
  const [issued, collected, outstanding, activeAccounts] = await Promise.all([
    db.getFirstAsync<{ total: number }>(
      `SELECT COALESCE(SUM(amount), 0) as total
       FROM credit_transactions
       WHERE datetime(date) BETWEEN datetime(?) AND datetime(?)`,
      [startDate, endDate],
    ),
    db.getFirstAsync<{ total: number }>(
      `SELECT COALESCE(SUM(amount), 0) as total
       FROM payments
       WHERE datetime(date) BETWEEN datetime(?) AND datetime(?)`,
      [startDate, endDate],
    ),
    // Outstanding is across all unpaid credit_transactions, regardless of
    // date range, that's the customer's actual balance, which must always
    // be shown.
    db.getFirstAsync<{ total: number }>(
      `SELECT COALESCE(SUM(amount - amount_paid), 0) as total
       FROM credit_transactions
       WHERE status NOT IN ('paid', 'cancelled')`,
    ),
    db.getFirstAsync<{ count: number }>(
      `SELECT COUNT(DISTINCT customer_id) as count
       FROM credit_transactions
       WHERE status NOT IN ('paid', 'cancelled')`,
    ),
  ]);

  return {
    issued: issued?.total || 0,
    collected: collected?.total || 0,
    outstanding: outstanding?.total || 0,
    activeAccounts: activeAccounts?.count || 0,
  };
};

export const getAgingBuckets = async (): Promise<AgingBucket[]> => {
  // Each query is a sargable range scan on the composite (status, date) index
  // added in migration v6.  We avoid CAST(julianday(...)...) which forces a
  // full-table scan because it is a non-deterministic expression on the column.
  const BASE = `
    SELECT
      COALESCE(SUM(amount - amount_paid), 0) AS amount,
      COUNT(*) AS count
    FROM credit_transactions
    WHERE status NOT IN ('paid', 'cancelled')
  `;

  const [b0, b1, b2, b3] = await Promise.all([
    // 0–7 days old: date >= today-7
    db.getFirstAsync<{ amount: number; count: number }>(
      `${BASE} AND date >= date('now', '-7 days')`,
    ),
    // 8–15 days old: date >= today-15 AND date < today-7
    db.getFirstAsync<{ amount: number; count: number }>(
      `${BASE} AND date >= date('now', '-15 days') AND date < date('now', '-7 days')`,
    ),
    // 16–30 days old: date >= today-30 AND date < today-15
    db.getFirstAsync<{ amount: number; count: number }>(
      `${BASE} AND date >= date('now', '-30 days') AND date < date('now', '-15 days')`,
    ),
    // Over 30 days old: date < today-30
    db.getFirstAsync<{ amount: number; count: number }>(
      `${BASE} AND date < date('now', '-30 days')`,
    ),
  ]);

  return [
    { range: '0-7 days', amount: b0?.amount ?? 0, count: b0?.count ?? 0 },
    { range: '8-15 days', amount: b1?.amount ?? 0, count: b1?.count ?? 0 },
    { range: '16-30 days', amount: b2?.amount ?? 0, count: b2?.count ?? 0 },
    { range: 'Over 30 days', amount: b3?.amount ?? 0, count: b3?.count ?? 0 },
  ];
};

// ==================== PRODUCT PROFITABILITY ====================

export interface ProductProfitability {
  id: number;
  name: string;
  totalRevenue: number;
  totalProfit: number;
  unitsSold: number;
  profitPerUnit: number;
  marginPercent: number;
}

export const getProductProfitability = async (
  dateRange: DateRange,
  limit: number = 10,
): Promise<ProductProfitability[]> => {
  const startDate = formatDateForSQL(startOfDay(dateRange.startDate));
  const endDate = formatDateForSQL(endOfDay(dateRange.endDate));

  // Only products whose cost_price is recorded make it into the leaderboard.
  // That's the only honest way to rank "most profitable" — partial cost data
  // would mislead the owner.
  const results = await db.getAllAsync<ProductProfitability>(
    `WITH sales_in_range AS (
       SELECT id FROM sales WHERE timestamp BETWEEN ? AND ? AND cancelled_at IS NULL
     ),
     product_sales AS (
       SELECT
         si.product_id,
         SUM(COALESCE(si.sold_unit_qty, si.quantity) * si.price) as totalRevenue,
         SUM(COALESCE(si.sold_unit_qty, si.quantity) * (si.price - COALESCE(si.cost_price, p.cost_price))) as totalProfit,
         SUM(COALESCE(si.sold_unit_qty, si.quantity)) as unitsSold,
         AVG(si.price - COALESCE(si.cost_price, p.cost_price)) as profitPerUnit
       FROM sale_items si
       JOIN products p ON si.product_id = p.id
       WHERE COALESCE(si.cost_price, p.cost_price) IS NOT NULL
         AND si.sale_id IN (SELECT id FROM sales_in_range)
       GROUP BY si.product_id
     )
     SELECT
       p.id,
       p.name,
       COALESCE(ps.totalRevenue, 0) as totalRevenue,
       COALESCE(ps.totalProfit, 0) as totalProfit,
       COALESCE(ps.unitsSold, 0) as unitsSold,
       COALESCE(ps.profitPerUnit, 0) as profitPerUnit,
       CASE
         WHEN COALESCE(ps.totalRevenue, 0) > 0
         THEN (COALESCE(ps.totalProfit, 0) / COALESCE(ps.totalRevenue, 0)) * 100
         ELSE 0
       END as marginPercent
     FROM products p
     JOIN product_sales ps ON p.id = ps.product_id
     ORDER BY totalProfit DESC
     LIMIT ?`,
    [startDate, endDate, limit],
  );

  return results;
};

// ==================== INSIGHTS ====================

export const getReportInsights = async (
  dateRange: DateRange,
): Promise<ReportInsight[]> => {
  const insights: ReportInsight[] = [];
  const startDate = formatDateForSQL(startOfDay(dateRange.startDate));
  const endDate = formatDateForSQL(endOfDay(dateRange.endDate));

  // The four insight queries don't depend on each other or on one another's
  // results, so run them concurrently instead of one after another.
  const [bestSeller, lowStockCount, highestCredit, lowestSalesDay] =
    await Promise.all([
      // Best selling item (factual, no cost data required)
      db.getFirstAsync<{
        name: string;
        quantity: number;
      }>(
        `SELECT p.name, SUM(COALESCE(si.sold_unit_qty, si.quantity)) as quantity
         FROM products p
         JOIN sale_items si ON p.id = si.product_id
         JOIN sales s ON si.sale_id = s.id
         WHERE s.timestamp BETWEEN ? AND ?
           AND s.cancelled_at IS NULL
         GROUP BY p.id
         ORDER BY quantity DESC
         LIMIT 1`,
        [startDate, endDate],
      ),
      // Low stock warning (factual)
      db.getFirstAsync<{ count: number }>(
        `SELECT COUNT(*) as count FROM products WHERE quantity > 0 AND quantity <= 5`,
      ),
      // Highest credit customer (factual, outstanding balance only)
      db.getFirstAsync<{
        name: string;
        amount: number;
      }>(
        `SELECT c.name, SUM(ct.amount - ct.amount_paid) as amount
         FROM customers c
         JOIN credit_transactions ct ON c.id = ct.customer_id
         WHERE ct.status NOT IN ('paid', 'cancelled')
         GROUP BY c.id
         ORDER BY amount DESC
         LIMIT 1`,
      ),
      // Day with lowest sales (factual)
      db.getFirstAsync<{
        date: string;
        amount: number;
      }>(
        `SELECT date(timestamp, 'localtime') as date, SUM(total) as amount
         FROM sales
         WHERE timestamp BETWEEN ? AND ?
           AND cancelled_at IS NULL
         GROUP BY date(timestamp, 'localtime')
         ORDER BY amount ASC
         LIMIT 1`,
        [startDate, endDate],
      ),
    ]);

  if (bestSeller) {
    insights.push({
      type: 'success',
      title: 'Top Performer',
      message: `${bestSeller.name} sold ${bestSeller.quantity} units`,
      icon: 'trophy',
    });
  }

  if (lowStockCount && lowStockCount.count > 0) {
    insights.push({
      type: 'warning',
      title: 'Stock Alert',
      message: `${lowStockCount.count} item${lowStockCount.count > 1 ? 's' : ''} ${lowStockCount.count > 1 ? 'need' : 'needs'} urgent restock`,
      icon: 'exclamation-triangle',
    });
  }

  if (highestCredit && highestCredit.amount > 0) {
    insights.push({
      type: 'info',
      title: 'Top Credit Account',
      message: `${highestCredit.name} owes ${formatCurrency(highestCredit.amount)}`,
      icon: 'user',
    });
  }

  if (lowestSalesDay && lowestSalesDay.amount < 1000) {
    insights.push({
      type: 'warning',
      title: 'Slow Day',
      message: `${lowestSalesDay.date} had only ₱${lowestSalesDay.amount.toFixed(2)} in sales`,
      icon: 'arrow-down',
    });
  }

  return insights;
};
