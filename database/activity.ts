import { db } from '../configs/sqlite';
import type {
  ActivityCursor,
  ActivityFilter,
  ActivityItem,
} from '../types/activity.types';

// Inventory and corrections store SQLite UTC text without a T; the rest store ISO or epoch ms.
const toMs = (ts: string | number | null): number => {
  if (ts === null) return 0;
  if (typeof ts === 'number') return ts;
  const ms = Date.parse(ts.includes('T') ? ts : `${ts.replace(' ', 'T')}Z`);
  return Number.isNaN(ms) ? 0 : ms;
};

const iso = (ts: string | number | null) => new Date(toMs(ts)).toISOString();

const STOCK_TYPES = "('restock', 'adjustment', 'damaged')";

// Payments mix ISO and SQLite text, so compare them through one normalized form.
const PAYMENT_AT = "strftime('%Y-%m-%dT%H:%M:%fZ', COALESCE(p.date, p.created_at))";

/** Cursor for the page after `items`: the last time shown, plus the keys already shown at it. */
export const nextActivityCursor = (
  items: ActivityItem[],
): ActivityCursor | null => {
  const last = items[items.length - 1];
  if (!last) return null;
  return {
    at: last.at,
    skip: items.filter((i) => i.at === last.at).map((i) => i.key),
  };
};

// Each source returns its newest rows, so the merged newest `limit` is exact.
export const getRecentActivity = async (
  limit: number,
  kind: ActivityFilter = 'all',
  cursor?: ActivityCursor,
): Promise<ActivityItem[]> => {
  const n = Math.max(1, Math.floor(limit));
  const skip = new Set(cursor?.skip ?? []);
  // Rows sharing the cursor time can fill source slots, so over-fetch by that many.
  const fetch = n + skip.size;
  const want = (k: ActivityFilter) => kind === 'all' || kind === k;

  const cursorIso = cursor?.at ?? '9999-12-31T23:59:59.999Z';
  const cursorSql = cursorIso.slice(0, 19).replace('T', ' ');
  const cursorMs = cursor ? Date.parse(cursor.at) : Number.MAX_SAFE_INTEGER;

  const [sales, payments, stock, cash, corrections] = await Promise.all([
    want('sale')
      ? db.getAllAsync<{
          id: number;
          total: number;
          payment_type: string;
          customer_name: string | null;
          timestamp: string;
        }>(
          `SELECT id, total, payment_type, customer_name, timestamp FROM sales
           WHERE timestamp <= ? ORDER BY timestamp DESC LIMIT ?`,
          [cursorIso, fetch],
        )
      : [],
    want('payment')
      ? db.getAllAsync<{
          id: number;
          customer_id: number;
          amount: number;
          at: string | null;
          name: string | null;
        }>(
          `SELECT p.id, p.customer_id, p.amount, ${PAYMENT_AT} AS at, c.name
           FROM payments p LEFT JOIN customers c ON c.id = p.customer_id
           WHERE ${PAYMENT_AT} <= ? ORDER BY at DESC LIMIT ?`,
          [cursorIso, fetch],
        )
      : [],
    want('stock')
      ? db.getAllAsync<{
          id: number;
          product_id: number;
          type: string;
          quantity: number;
          adjustment_sign: string | null;
          timestamp: string;
          product_name: string | null;
        }>(
          `SELECT t.id, t.product_id, t.type, t.quantity, t.adjustment_sign, t.timestamp, p.name AS product_name
           FROM inventory_transactions t LEFT JOIN products p ON p.id = t.product_id
           WHERE t.type IN ${STOCK_TYPES} AND t.timestamp <= ?
           ORDER BY t.timestamp DESC, t.id DESC LIMIT ?`,
          [cursorSql, fetch],
        )
      : [],
    want('cash')
      ? db.getAllAsync<{
          id: string;
          entry_type: string;
          amount: number;
          expense_category: string | null;
          note: string | null;
          created_at: number;
        }>(
          `SELECT id, entry_type, amount, expense_category, note, created_at FROM financial_entries
           WHERE created_at <= ? ORDER BY created_at DESC LIMIT ?`,
          [cursorMs, fetch],
        )
      : [],
    want('correction')
      ? db.getAllAsync<{
          id: number;
          sale_id: number;
          kind: string;
          sale_total: number | null;
          created_at: string;
        }>(
          `SELECT id, sale_id, kind, sale_total, created_at FROM sale_corrections
           WHERE created_at <= ? ORDER BY created_at DESC, id DESC LIMIT ?`,
          [cursorSql, fetch],
        )
      : [],
  ]);

  const items: ActivityItem[] = [
    ...sales.map((r) => ({
      key: `sale-${r.id}`,
      kind: 'sale' as const,
      at: iso(r.timestamp),
      amount: r.total,
      quantity: null,
      subtype: r.payment_type === 'cash' ? 'cash' : 'credit',
      label: r.customer_name,
      category: null,
      targetId: r.id,
    })),
    ...payments.map((r) => ({
      key: `payment-${r.id}`,
      kind: 'payment' as const,
      at: iso(r.at),
      amount: r.amount,
      quantity: null,
      subtype: 'payment',
      label: r.name,
      category: null,
      targetId: r.customer_id,
    })),
    ...stock.map((r) => {
      const out =
        r.type === 'damaged' ||
        (r.type === 'adjustment' && r.adjustment_sign === 'negative');
      return {
        key: `stock-${r.id}`,
        kind: 'stock' as const,
        at: iso(r.timestamp),
        amount: null,
        quantity: out ? -Math.abs(r.quantity) : Math.abs(r.quantity),
        subtype: r.type,
        label: r.product_name,
        category: null,
        targetId: r.product_id,
      };
    }),
    ...cash.map((r) => ({
      key: `cash-${r.id}`,
      kind: 'cash' as const,
      at: iso(r.created_at),
      amount: -r.amount,
      quantity: null,
      subtype: r.entry_type,
      label: r.note?.trim() || null,
      category: r.expense_category,
      targetId: null,
    })),
    ...corrections.map((r) => ({
      key: `correction-${r.id}`,
      kind: 'correction' as const,
      at: iso(r.created_at),
      amount: r.sale_total,
      quantity: null,
      subtype: r.kind,
      label: null,
      category: null,
      targetId: r.sale_id,
    })),
  ];

  return items
    .filter((i) => !skip.has(i.key))
    .sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : a.key < b.key ? 1 : -1))
    .slice(0, n);
};
