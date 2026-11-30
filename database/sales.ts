import { db } from '../configs/sqlite';
import { getCurrentLocalTimestamp } from '@/utils/timezone';
import { soldQty } from '@/utils/saleItems';
import { useBackupCounter } from '../stores/backupCounter';
import * as Crypto from 'expo-crypto';
import {
  Sale,
  SaleItemWithProduct,
  SaleWithItems,
  SaleStats,
} from '@/types/sales.types';
import { OverrideReasonCode } from '@/types';
import { getAppSetting } from './settings';
import { getCustomerCreditSummary } from './credits';
import { removeReceiptFile } from '@/lib/receipt-storage';

export const initSalesTables = async () => {
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS sales (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      total INTEGER NOT NULL,
      payment_type TEXT NOT NULL DEFAULT 'cash' CHECK(payment_type IN ('cash', 'credit')),
      customer_name TEXT,
      customer_credit_id INTEGER REFERENCES customers(id) ON DELETE SET NULL,
      credit_transaction_id INTEGER REFERENCES credit_transactions(id) ON DELETE SET NULL,
      timestamp TEXT DEFAULT CURRENT_TIMESTAMP,
      override_reason_code TEXT,
      override_reason_note TEXT,
      cancelled_at TEXT,
      cancelled_by_kind TEXT CHECK(cancelled_by_kind IN ('void','refund','price_correction') OR cancelled_by_kind IS NULL),
      cancelled_by_correction_id INTEGER REFERENCES sale_corrections(id)
    );

    CREATE TABLE IF NOT EXISTS sale_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sale_id INTEGER NOT NULL REFERENCES sales(id),
      product_id INTEGER NOT NULL REFERENCES products(id),
      quantity INTEGER NOT NULL,
      price INTEGER NOT NULL,
      sold_unit_name TEXT,
      sold_unit_qty INTEGER,
      conversion_factor INTEGER,
      cost_price INTEGER
    );

    CREATE INDEX IF NOT EXISTS idx_sales_timestamp ON sales(timestamp);
    CREATE INDEX IF NOT EXISTS idx_sales_credit_txn ON sales(credit_transaction_id);
    CREATE INDEX IF NOT EXISTS idx_sale_items_sale_id ON sale_items(sale_id);
    CREATE INDEX IF NOT EXISTS idx_sale_items_product_id ON sale_items(product_id);
  `);
};

export class SaleAlreadyCancelledError extends Error {
  saleId: number;
  constructor(saleId: number) {
    super(`Sale ${saleId} has already been cancelled`);
    this.name = 'SaleAlreadyCancelledError';
    this.saleId = saleId;
  }
}

export class SaleLockedError extends Error {
  saleId: number;
  constructor(saleId: number) {
    super(
      `Sale ${saleId} belongs to a closed cash session and cannot be corrected`,
    );
    this.name = 'SaleLockedError';
    this.saleId = saleId;
  }
}

export class VoidWindowExceededError extends Error {
  saleId: number;
  windowHours: number;
  hoursSinceSale: number;
  constructor(saleId: number, windowHours: number, hoursSinceSale: number) {
    super(
      `Sale ${saleId} is outside the ${windowHours}-hour correction window (${hoursSinceSale.toFixed(1)}h since sale)`,
    );
    this.name = 'VoidWindowExceededError';
    this.saleId = saleId;
    this.windowHours = windowHours;
    this.hoursSinceSale = hoursSinceSale;
  }
}

export class NoOpenCashSessionError extends Error {
  constructor() {
    super('No open cash session exists for today');
    this.name = 'NoOpenCashSessionError';
  }
}

export class InsufficientStockError extends Error {
  productId: number;
  available: number;
  requested: number;
  constructor(productId: number, available: number, requested: number) {
    super(
      `Insufficient stock for product ${productId}: requested ${requested}, available ${available}`,
    );
    this.name = 'InsufficientStockError';
    this.productId = productId;
    this.available = available;
    this.requested = requested;
  }
}

export interface InsertSaleItemInput {
  product_id: number;
  quantity: number;
  price: number;
  selected_unit?: 'retail' | 'wholesale';
  sold_unit_name?: string;
  sold_unit_qty?: number;
  conversion_factor?: number | null;
  cost_price?: number | null;
}

export const insertSale = async (
  items: InsertSaleItemInput[],
  payment_type: 'cash' | 'credit' = 'cash',
  customer_name?: string,
  customer_credit_id?: number,
  overrideReasonCode?: OverrideReasonCode,
  overrideReasonNote?: string | null,
  due_date?: string | null,
): Promise<number> => {
  if (!items || items.length === 0) {
    throw new Error('Cannot insert a sale with no items');
  }

  const total = items.reduce(
    (sum, item) => sum + item.quantity * item.price,
    0,
  );
  const timestamp = getCurrentLocalTimestamp();

  try {
    await db.execAsync('BEGIN TRANSACTION;');

    for (const item of items) {
      const productRow = await db.getFirstAsync<{
        quantity: number;
        cost_price: number | null;
        wholesale_cost_price: number | null;
        retail_unit_name: string;
        wholesale_unit_name: string | null;
        conversion_factor: number | null;
      }>(
        'SELECT quantity, cost_price, wholesale_cost_price, retail_unit_name, wholesale_unit_name, conversion_factor FROM products WHERE id = ?',
        [item.product_id],
      );
      const available = productRow?.quantity ?? 0;
      if (item.quantity <= 0) {
        throw new Error(
          `Invalid quantity for product ${item.product_id}: ${item.quantity}`,
        );
      }
      const isWholesale =
        item.selected_unit === 'wholesale' &&
        productRow?.conversion_factor != null &&
        productRow.conversion_factor >= 2;
      const piecesRequired = isWholesale
        ? item.quantity * productRow!.conversion_factor!
        : item.quantity;

      if (available < piecesRequired) {
        throw new InsufficientStockError(
          item.product_id,
          available,
          piecesRequired,
        );
      }
    }

    const saleResult = await db.runAsync(
      'INSERT INTO sales (total, payment_type, customer_name, customer_credit_id, timestamp, override_reason_code, override_reason_note) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [
        total,
        payment_type,
        customer_name || null,
        customer_credit_id || null,
        timestamp,
        overrideReasonCode || null,
        overrideReasonNote || null,
      ],
    );
    const saleId = saleResult.lastInsertRowId;

    for (const item of items) {
      const productRow = await db.getFirstAsync<{
        cost_price: number | null;
        wholesale_cost_price: number | null;
        retail_unit_name: string;
        wholesale_unit_name: string | null;
        conversion_factor: number | null;
      }>(
        'SELECT cost_price, wholesale_cost_price, retail_unit_name, wholesale_unit_name, conversion_factor FROM products WHERE id = ?',
        [item.product_id],
      );

      const isWholesale =
        item.selected_unit === 'wholesale' &&
        productRow?.conversion_factor != null &&
        productRow.conversion_factor >= 2;
      const piecesDeducted = isWholesale
        ? item.quantity * productRow!.conversion_factor!
        : item.quantity;
      const soldUnitName =
        item.sold_unit_name ||
        (isWholesale
          ? productRow?.wholesale_unit_name || 'Case'
          : productRow?.retail_unit_name || 'Pc');
      const soldUnitQty = item.sold_unit_qty ?? item.quantity;
      const conversionFactor = isWholesale
        ? productRow?.conversion_factor
        : null;
      const costPriceSnapshot =
        item.cost_price !== undefined
          ? item.cost_price
          : isWholesale
            ? (productRow?.wholesale_cost_price ?? null)
            : (productRow?.cost_price ?? null);

      await db.runAsync(
        `INSERT INTO sale_items (
          sale_id, product_id, quantity, price, sold_unit_name, sold_unit_qty, conversion_factor, cost_price
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          saleId,
          item.product_id,
          piecesDeducted,
          item.price,
          soldUnitName,
          soldUnitQty,
          conversionFactor ?? null,
          costPriceSnapshot ?? null,
        ],
      );

      await db.runAsync(
        'UPDATE products SET quantity = quantity - ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [piecesDeducted, item.product_id],
      );

      await db.runAsync(
        'INSERT INTO inventory_transactions (product_id, type, quantity) VALUES (?, ?, ?)',
        [item.product_id, 'sale', piecesDeducted],
      );
    }

    if (payment_type === 'credit') {
      if (!customer_credit_id) {
        throw new Error(
          'Credit sale requires a customer_credit_id to link the utang entry',
        );
      }
      // Backstop for the checkout UI: over-limit credit needs an owner override.
      const summary = await getCustomerCreditSummary(customer_credit_id);
      if (
        summary?.creditLimit != null &&
        summary.blockOnExceed &&
        !overrideReasonCode &&
        summary.balance + total > summary.creditLimit
      ) {
        throw new Error('Credit limit exceeded: owner approval required');
      }
      const creditResult = await db.runAsync(
        "INSERT INTO credit_transactions (customer_id, amount, status, date, due_date, override_reason_code, override_reason_note) VALUES (?, ?, 'unpaid', ?, ?, ?, ?)",
        [
          customer_credit_id,
          total,
          timestamp,
          due_date || null,
          overrideReasonCode || null,
          overrideReasonNote || null,
        ],
      );
      const creditTxnId = creditResult.lastInsertRowId;
      await db.runAsync(
        'UPDATE sales SET credit_transaction_id = ? WHERE id = ?',
        [creditTxnId, saleId],
      );
    }

    await db.execAsync('COMMIT;');

    try {
      useBackupCounter.getState().bump();
    } catch {}

    return saleId;
  } catch (err) {
    if (__DEV__) console.log('[perf] insertSale FAILED:', err);
    try {
      await db.execAsync('ROLLBACK;');
    } catch (rollbackErr) {
      if (__DEV__)
        console.log('[perf] insertSale ROLLBACK failed:', rollbackErr);
    }
    throw err;
  }
};

export const getSale = async (id: number): Promise<SaleWithItems | null> => {
  const sale = await db.getFirstAsync<Sale>(
    'SELECT * FROM sales WHERE id = ?',
    [id],
  );
  if (!sale) return null;

  const items = await db.getAllAsync<SaleItemWithProduct>(
    `SELECT si.*, p.name as product_name
     FROM sale_items si
     JOIN products p ON si.product_id = p.id
     WHERE si.sale_id = ?`,
    [id],
  );

  return { ...sale, items, items_count: items.length };
};

export const getAllSales = async (): Promise<SaleWithItems[]> => {
  const sales = await db.getAllAsync<Sale>(
    'SELECT * FROM sales ORDER BY timestamp DESC',
  );

  if (sales.length === 0) return [];

  // Fetch all sale items in a single query
  const allItems = await db.getAllAsync<
    SaleItemWithProduct & { sale_id: number }
  >(
    `SELECT si.*, p.name as product_name
     FROM sale_items si
     JOIN products p ON si.product_id = p.id`,
  );

  // Group items by sale_id in memory
  const itemsBySaleId: Record<number, SaleItemWithProduct[]> = {};
  for (const item of allItems) {
    if (!itemsBySaleId[item.sale_id]) {
      itemsBySaleId[item.sale_id] = [];
    }
    itemsBySaleId[item.sale_id]!.push({
      id: item.id,
      sale_id: item.sale_id,
      product_id: item.product_id,
      quantity: item.quantity,
      price: item.price,
      product_name: item.product_name,
    });
  }

  return sales.map((sale) => {
    const items = itemsBySaleId[sale.id] || [];
    return { ...sale, items, items_count: items.length };
  });
};

export const getRecentSales = async (
  limit: number,
): Promise<SaleWithItems[]> => {
  const sales = await db.getAllAsync<Sale>(
    'SELECT * FROM sales ORDER BY timestamp DESC LIMIT ?',
    [limit],
  );

  if (sales.length === 0) return [];

  const saleIds = sales.map((s) => s.id);
  const placeholders = saleIds.map(() => '?').join(',');
  const allItems = await db.getAllAsync<
    SaleItemWithProduct & { sale_id: number }
  >(
    `SELECT si.*, p.name as product_name
     FROM sale_items si
     JOIN products p ON si.product_id = p.id
     WHERE si.sale_id IN (${placeholders})`,
    saleIds,
  );

  const itemsBySaleId: Record<number, SaleItemWithProduct[]> = {};
  for (const item of allItems) {
    if (!itemsBySaleId[item.sale_id]) {
      itemsBySaleId[item.sale_id] = [];
    }
    itemsBySaleId[item.sale_id]!.push({
      id: item.id,
      sale_id: item.sale_id,
      product_id: item.product_id,
      quantity: item.quantity,
      price: item.price,
      product_name: item.product_name,
    });
  }

  return sales.map((sale) => {
    const items = itemsBySaleId[sale.id] || [];
    return { ...sale, items, items_count: items.length };
  });
};

export const hasSales = async (): Promise<boolean> => {
  const row = await db.getFirstAsync<{ exists_val: number }>(
    'SELECT EXISTS(SELECT 1 FROM sales) as exists_val',
  );
  return !!row?.exists_val;
};

/** Number of recorded sales, without loading the rows. */
export const getSalesCount = async (): Promise<number> => {
  const row = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) as count FROM sales',
  );
  return row?.count ?? 0;
};

export const getSalesByDateRange = async (
  startDate: string,
  endDate: string,
): Promise<SaleWithItems[]> => {
  const sales = await db.getAllAsync<Sale>(
    'SELECT * FROM sales WHERE timestamp BETWEEN ? AND ? ORDER BY timestamp DESC',
    [startDate, endDate],
  );

  if (sales.length === 0) return [];

  const allItems: (SaleItemWithProduct & { sale_id: number })[] = [];
  const MAX_VARS = 900;
  const saleIds = sales.map((s) => s.id);
  for (let i = 0; i < saleIds.length; i += MAX_VARS) {
    const chunk = saleIds.slice(i, i + MAX_VARS);
    const placeholders = chunk.map(() => '?').join(',');
    const rows = await db.getAllAsync<
      SaleItemWithProduct & { sale_id: number }
    >(
      `SELECT si.*, p.name as product_name
        FROM sale_items si
        JOIN products p ON si.product_id = p.id
        WHERE si.sale_id IN (${placeholders})`,
      chunk,
    );
    allItems.push(...rows);
  }

  // Group items by sale_id in memory
  const itemsBySaleId: Record<number, SaleItemWithProduct[]> = {};
  for (const item of allItems) {
    if (!itemsBySaleId[item.sale_id]) {
      itemsBySaleId[item.sale_id] = [];
    }
    itemsBySaleId[item.sale_id]!.push({
      id: item.id,
      sale_id: item.sale_id,
      product_id: item.product_id,
      quantity: item.quantity,
      price: item.price,
      product_name: item.product_name,
    });
  }

  return sales.map((sale) => {
    const items = itemsBySaleId[sale.id] || [];
    return { ...sale, items, items_count: items.length };
  });
};

export const getSaleItems = async (
  sale_id: number,
): Promise<SaleItemWithProduct[]> => {
  return await db.getAllAsync<SaleItemWithProduct>(
    `SELECT si.*, p.name as product_name
     FROM sale_items si
     JOIN products p ON si.product_id = p.id
     WHERE si.sale_id = ?`,
    [sale_id],
  );
};

export const getTodayStats = async (): Promise<SaleStats> => {
  // Timestamps are stored in UTC, so today is matched as the local day's UTC range.
  const dayStart = new Date();
  dayStart.setHours(0, 0, 0, 0);
  const dayEnd = new Date(dayStart);
  dayEnd.setHours(23, 59, 59, 999);
  return getSaleStatsBetween(dayStart, dayEnd);
};

/** Sale stats for any window, such as yesterday up to this time of day. */
export const getSaleStatsBetween = async (
  dayStart: Date,
  dayEnd: Date,
): Promise<SaleStats> => {
  // total is cash only: utang is not paid yet. Cancelled checkouts are excluded.
  const stats = await db.getFirstAsync<{
    total: number;
    credit_total: number;
    items_sold: number;
    credit_sales: number;
    cash_count: number;
    transaction_count: number;
  }>(
    `SELECT
      COALESCE(SUM(CASE WHEN payment_type = 'cash' THEN total ELSE 0 END), 0) as total,
      COALESCE(SUM(CASE WHEN payment_type = 'credit' THEN total ELSE 0 END), 0) as credit_total,
      COALESCE(SUM((SELECT SUM(quantity) FROM sale_items WHERE sale_id = sales.id)), 0) as items_sold,
      COALESCE(SUM(CASE WHEN payment_type = 'credit' THEN 1 ELSE 0 END), 0) as credit_sales,
      COALESCE(SUM(CASE WHEN payment_type = 'cash' THEN 1 ELSE 0 END), 0) as cash_count,
      COUNT(*) as transaction_count
      FROM sales
      WHERE timestamp BETWEEN ? AND ?
        AND cancelled_at IS NULL`,
    [dayStart.toISOString(), dayEnd.toISOString()],
  );

  return (
    stats || {
      total: 0,
      credit_total: 0,
      items_sold: 0,
      credit_sales: 0,
      cash_count: 0,
      transaction_count: 0,
    }
  );
};

export const deleteSale = async (id: number) => {
  await db.withTransactionAsync(async () => {
    const sale = await db.getFirstAsync<
      Sale & { credit_transaction_id: number | null; timestamp: string }
    >('SELECT id, credit_transaction_id, timestamp FROM sales WHERE id = ?', [
      id,
    ]);
    if (!sale) return;
    const isLocked = await db.getFirstAsync<{ id: string }>(
      `SELECT id FROM cash_sessions
       WHERE status = 'closed'
         AND ? >= opening_timestamp
         AND ? <= closing_timestamp
       LIMIT 1`,
      [sale.timestamp, sale.timestamp],
    );
    if (isLocked) {
      throw new Error(
        'Cannot delete a sale belonging to a closed cash session',
      );
    }
    const items = await getSaleItems(id);
    if (sale.credit_transaction_id) {
      await db.runAsync('DELETE FROM credit_transactions WHERE id = ?', [
        sale.credit_transaction_id,
      ]);
    }
    for (const item of items) {
      await db.runAsync(
        'UPDATE products SET quantity = quantity + ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [item.quantity, item.product_id],
      );
      await db.runAsync(
        'INSERT INTO inventory_transactions (product_id, type, quantity) VALUES (?, ?, ?)',
        [item.product_id, 'restock', item.quantity],
      );
    }
    // 3. Drop the sale header and its items.
    await db.runAsync('DELETE FROM sale_items WHERE sale_id = ?', [id]);
    await db.runAsync('DELETE FROM sales WHERE id = ?', [id]);
  });
};

interface CorrectionActor {
  actorUser: string;
  witnessUser: string | null;
  reasonCode: string;
  note?: string | undefined;
}

interface CorrectionSaleRow {
  id: number;
  total: number;
  payment_type: 'cash' | 'credit';
  timestamp: string;
  cancelled_at: string | null;
  credit_transaction_id: number | null;
}

const assertCanCorrectSale = async (
  saleId: number,
  correctionKind: 'void' | 'refund' | 'price_correction',
): Promise<{
  sale: CorrectionSaleRow;
  items: SaleItemWithProduct[];
  voidWindowHours: number;
}> => {
  const sale = await db.getFirstAsync<CorrectionSaleRow>(
    'SELECT id, total, payment_type, timestamp, cancelled_at, credit_transaction_id FROM sales WHERE id = ?',
    [saleId],
  );
  if (!sale) {
    throw new Error(`Sale ${saleId} not found`);
  }
  if (sale.cancelled_at) {
    throw new SaleAlreadyCancelledError(saleId);
  }

  // The locked-cash-session guard mirrors `deleteSale` at line 477-489.
  const isLocked = await db.getFirstAsync<{ id: string }>(
    `SELECT id FROM cash_sessions
     WHERE status = 'closed'
       AND ? >= opening_timestamp
       AND ? <= closing_timestamp
     LIMIT 1`,
    [sale.timestamp, sale.timestamp],
  );
  if (isLocked) {
    throw new SaleLockedError(saleId);
  }

  const windowSetting = await getAppSetting('void_window_hours');
  const voidWindowHours = windowSetting ? Number(windowSetting) : 24;
  const saleMs = Date.parse(sale.timestamp);
  const hoursSinceSale = (Date.now() - saleMs) / 36e5;
  if (
    correctionKind !== 'price_correction' &&
    hoursSinceSale > voidWindowHours
  ) {
    throw new VoidWindowExceededError(saleId, voidWindowHours, hoursSinceSale);
  }

  const items = await getSaleItems(saleId);
  return { sale, items, voidWindowHours };
};

/**
 * Takes back what the suki already paid on a credit sale that is being voided
 * or refunded: the paid slices leave `payments`, and the cash part goes out as
 * a cash refund. Run inside the correction transaction; returns proof files to
 * delete after the commit.
 */
const refundCreditPayments = async (
  creditId: number | null,
  saleId: number,
  correctionId: number,
): Promise<string[]> => {
  if (!creditId) return [];
  const slices = await db.getAllAsync<{
    payment_id: number;
    amount: number;
    payment_method: string | null;
    date: string;
  }>(
    `SELECT pa.payment_id, pa.amount, p.payment_method, p.date
     FROM payment_allocations pa JOIN payments p ON p.id = pa.payment_id
     WHERE pa.credit_transaction_id = ?
     UNION ALL
     SELECT p.id, p.amount, p.payment_method, p.date
     FROM payments p
     WHERE p.credit_transaction_id = ?
       AND p.id NOT IN (SELECT payment_id FROM payment_allocations)`,
    [creditId, creditId],
  );
  if (slices.length === 0) return [];

  let cashBack = 0;
  const proofPaths: string[] = [];
  for (const s of slices) {
    const locked = await db.getFirstAsync<{ id: string }>(
      `SELECT id FROM cash_sessions
       WHERE status = 'closed' AND ? >= opening_timestamp AND ? <= closing_timestamp
       LIMIT 1`,
      [s.date, s.date],
    );
    if (locked) throw new SaleLockedError(saleId);

    if (s.payment_method === 'cash') cashBack += s.amount;
    await db.runAsync('UPDATE payments SET amount = amount - ? WHERE id = ?', [
      s.amount,
      s.payment_id,
    ]);
    const left = await db.getFirstAsync<{ amount: number }>(
      'SELECT amount FROM payments WHERE id = ?',
      [s.payment_id],
    );
    if (left && left.amount <= 0) {
      const proofs = await db.getAllAsync<{ relative_path: string }>(
        'SELECT relative_path FROM payment_proofs WHERE payment_id = ?',
        [s.payment_id],
      );
      proofPaths.push(...proofs.map((p) => p.relative_path));
      // Cascades to the allocation and proof rows.
      await db.runAsync('DELETE FROM payments WHERE id = ?', [s.payment_id]);
    }
  }
  await db.runAsync(
    'DELETE FROM payment_allocations WHERE credit_transaction_id = ?',
    [creditId],
  );
  await db.runAsync(
    'UPDATE credit_transactions SET amount_paid = 0 WHERE id = ?',
    [creditId],
  );

  if (cashBack > 0) {
    const now = getCurrentLocalTimestamp();
    const session = await db.getFirstAsync<{ id: string }>(
      `SELECT id FROM cash_sessions
       WHERE status = 'open' AND substr(?, 1, 10) = business_date
       LIMIT 1`,
      [now],
    );
    // Drawer sessions are legacy; skip the entry when none is open.
    if (session) {
      await db.runAsync(
        `INSERT INTO cash_entries (
          id, session_id, type, amount, notes, timestamp, created_at
        ) VALUES (?, ?, 'cash_refund', ?, ?, ?, ?)`,
        [
          Crypto.randomUUID(),
          session.id,
          cashBack,
          `credit-payments:${saleId}:${correctionId}`,
          now,
          Date.now(),
        ],
      );
    }
  }
  return proofPaths;
};

export const voidSale = async (
  saleId: number,
  args: CorrectionActor,
): Promise<number> => {
  let correctionId = 0;
  let proofPaths: string[] = [];
  await db.withTransactionAsync(async () => {
    const { sale, items } = await assertCanCorrectSale(saleId, 'void');

    const correctionResult = await db.runAsync(
      `INSERT INTO sale_corrections (
        sale_id, kind, actor_reason_code, actor_note, actor_user, witness_user, sale_total
      ) VALUES (?, 'void', ?, ?, ?, ?, ?)`,
      [
        saleId,
        args.reasonCode,
        args.note ?? null,
        args.actorUser,
        args.witnessUser,
        sale.total,
      ],
    );
    correctionId = Number(correctionResult.lastInsertRowId);

    for (const item of items) {
      await db.runAsync(
        'UPDATE products SET quantity = quantity + ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [item.quantity, item.product_id],
      );
      await db.runAsync(
        `INSERT INTO inventory_transactions
          (product_id, type, quantity, adjustment_sign, note)
         VALUES (?, 'adjustment', ?, 'positive', ?)`,
        [item.product_id, item.quantity, `void:${correctionId}`],
      );
    }

    if (sale.payment_type === 'cash') {
      const session = await db.getFirstAsync<{ id: string }>(
        `SELECT id FROM cash_sessions
         WHERE status = 'open'
           AND substr(?, 1, 10) = business_date
         LIMIT 1`,
        [sale.timestamp],
      );
      // Drawer sessions are legacy. Only mirror the refund into a session
      // that is still open; never block the void because none exists.
      if (session) {
        await db.runAsync(
          `INSERT INTO cash_entries (
            id, session_id, type, amount, notes, timestamp, created_at
          ) VALUES (?, ?, 'cash_refund', ?, ?, ?, ?)`,
          [
            Crypto.randomUUID(),
            session.id,
            sale.total,
            `void:${saleId}:${correctionId}`,
            getCurrentLocalTimestamp(),
            Date.now(),
          ],
        );
      }
    } else {
      proofPaths = await refundCreditPayments(
        sale.credit_transaction_id,
        saleId,
        correctionId,
      );
      await db.runAsync(
        `UPDATE credit_transactions
         SET status = 'cancelled',
             cancelled_at = ?,
             cancelled_by_correction_id = ?
         WHERE id = ?`,
        [getCurrentLocalTimestamp(), correctionId, sale.credit_transaction_id],
      );
    }

    await db.runAsync(
      `UPDATE sales
       SET cancelled_at = ?,
           cancelled_by_kind = 'void',
           cancelled_by_correction_id = ?
       WHERE id = ?`,
      [getCurrentLocalTimestamp(), correctionId, saleId],
    );
  });
  for (const path of proofPaths) await removeReceiptFile(path).catch(() => {});
  return correctionId;
};

export const refundSale = async (
  saleId: number,
  args: CorrectionActor & { reasonCode: 'returned_damaged' | 'returned_other' },
): Promise<number> => {
  let correctionId = 0;
  let proofPaths: string[] = [];
  await db.withTransactionAsync(async () => {
    const { sale, items } = await assertCanCorrectSale(saleId, 'refund');

    const correctionResult = await db.runAsync(
      `INSERT INTO sale_corrections (
        sale_id, kind, actor_reason_code, actor_note, actor_user, witness_user, refund_payment_type, sale_total
      ) VALUES (?, 'refund', ?, ?, ?, ?, 'cash', ?)`,
      [
        saleId,
        args.reasonCode,
        args.note ?? null,
        args.actorUser,
        args.witnessUser,
        sale.total,
      ],
    );
    correctionId = Number(correctionResult.lastInsertRowId);

    for (const item of items) {
      await db.runAsync(
        'UPDATE products SET quantity = quantity + ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [item.quantity, item.product_id],
      );
      await db.runAsync(
        `INSERT INTO inventory_transactions
          (product_id, type, quantity, adjustment_sign, note)
         VALUES (?, 'adjustment', ?, 'positive', ?)`,
        [
          item.product_id,
          item.quantity,
          `refund:${correctionId}:${args.reasonCode}`,
        ],
      );
    }

    if (sale.payment_type === 'cash') {
      const session = await db.getFirstAsync<{ id: string }>(
        `SELECT id FROM cash_sessions
         WHERE status = 'open'
           AND substr(?, 1, 10) = business_date
         LIMIT 1`,
        [sale.timestamp],
      );
      if (session) {
        await db.runAsync(
          `INSERT INTO cash_entries (
            id, session_id, type, amount, notes, timestamp, created_at
          ) VALUES (?, ?, 'cash_refund', ?, ?, ?, ?)`,
          [
            Crypto.randomUUID(),
            session.id,
            sale.total,
            `refund:${saleId}:${correctionId}`,
            getCurrentLocalTimestamp(),
            Date.now(),
          ],
        );
      }
    } else {
      proofPaths = await refundCreditPayments(
        sale.credit_transaction_id,
        saleId,
        correctionId,
      );
      await db.runAsync(
        `UPDATE credit_transactions
         SET status = 'cancelled',
             cancelled_at = ?,
             cancelled_by_correction_id = ?
         WHERE id = ?`,
        [getCurrentLocalTimestamp(), correctionId, sale.credit_transaction_id],
      );
    }

    await db.runAsync(
      `UPDATE sales
       SET cancelled_at = ?,
           cancelled_by_kind = 'refund',
           cancelled_by_correction_id = ?
       WHERE id = ?`,
      [getCurrentLocalTimestamp(), correctionId, saleId],
    );
  });
  for (const path of proofPaths) await removeReceiptFile(path).catch(() => {});
  return correctionId;
};

export const correctSalePrice = async (
  saleId: number,
  args: CorrectionActor & {
    priceChanges: { saleItemId: number; newPrice: number }[];
  },
): Promise<number> => {
  let correctionId = 0;
  await db.withTransactionAsync(async () => {
    const { sale, items } = await assertCanCorrectSale(
      saleId,
      'price_correction',
    );

    const correctionResult = await db.runAsync(
      `INSERT INTO sale_corrections (
        sale_id, kind, actor_reason_code, actor_note, actor_user, witness_user, sale_total
      ) VALUES (?, 'price_correction', ?, ?, ?, ?, ?)`,
      [
        saleId,
        args.reasonCode,
        args.note ?? null,
        args.actorUser,
        args.witnessUser,
        sale.total,
      ],
    );
    correctionId = Number(correctionResult.lastInsertRowId);

    let totalDelta = 0;
    let changedLines = 0;
    for (const change of args.priceChanges) {
      const item = items.find((i) => i.id === change.saleItemId);
      if (!item) continue;
      if (change.newPrice === item.price) continue;
      const priceDelta = change.newPrice - item.price;
      totalDelta += priceDelta * soldQty(item);
      changedLines += 1;

      await db.runAsync(
        `INSERT INTO sale_correction_lines (
          correction_id, sale_item_id, old_price, new_price, price_delta
        ) VALUES (?, ?, ?, ?, ?)`,
        [
          correctionId,
          change.saleItemId,
          item.price,
          change.newPrice,
          priceDelta,
        ],
      );
      await db.runAsync('UPDATE sale_items SET price = ? WHERE id = ?', [
        change.newPrice,
        change.saleItemId,
      ]);
    }

    if (changedLines === 0) return;

    // Recompute the sale total from the line items (price × sold units, not pieces).
    const recomputed = await db.getFirstAsync<{ total: number }>(
      `SELECT COALESCE(SUM(price * COALESCE(sold_unit_qty, quantity)), 0) as total FROM sale_items WHERE sale_id = ?`,
      [saleId],
    );
    const newTotal = recomputed?.total ?? sale.total;
    await db.runAsync('UPDATE sales SET total = ? WHERE id = ?', [
      newTotal,
      saleId,
    ]);

    if (totalDelta === 0) return;

    if (sale.payment_type === 'cash') {
      const session = await db.getFirstAsync<{
        id: string;
        opening_timestamp: string;
      }>(
        `SELECT id, opening_timestamp FROM cash_sessions
         WHERE status = 'open'
           AND substr(?, 1, 10) = business_date
         LIMIT 1`,
        [sale.timestamp],
      );
      if (session && sale.timestamp < session.opening_timestamp) {
        if (totalDelta < 0) {
          await db.runAsync(
            `INSERT INTO cash_entries (id, session_id, type, amount, notes, timestamp, created_at)
             VALUES (?, ?, 'cash_refund', ?, ?, ?, ?)`,
            [
              Crypto.randomUUID(),
              session.id,
              -totalDelta,
              `price_correction:${saleId}:${correctionId}`,
              getCurrentLocalTimestamp(),
              Date.now(),
            ],
          );
        } else {
          await db.runAsync(
            `INSERT INTO cash_entries (id, session_id, type, amount, notes, timestamp, created_at)
             VALUES (?, ?, 'owner_addition', ?, ?, ?, ?)`,
            [
              Crypto.randomUUID(),
              session.id,
              totalDelta,
              `price_correction:${saleId}:${correctionId}`,
              getCurrentLocalTimestamp(),
              Date.now(),
            ],
          );
        }
      }
    } else if (sale.credit_transaction_id) {
      // Credit case: amount = amount + totalDelta (lowering the debt
      // means reducing amount). The customer's running balance
      // recomputes live per project convention.
      const credit = await db.getFirstAsync<{
        amount: number;
        amount_paid: number;
        status: string;
      }>(
        'SELECT amount, amount_paid, status FROM credit_transactions WHERE id = ?',
        [sale.credit_transaction_id],
      );
      if (credit) {
        const newAmount = credit.amount + totalDelta;
        // Throwing rolls back the whole correction, so no negative balance.
        if (newAmount < credit.amount_paid) {
          throw new Error('New price is lower than what the suki already paid');
        }
        const newStatus =
          credit.status === 'cancelled'
            ? 'cancelled'
            : newAmount === credit.amount_paid
              ? 'paid'
              : credit.amount_paid > 0
                ? 'partial'
                : 'unpaid';
        await db.runAsync(
          'UPDATE credit_transactions SET amount = ?, status = ? WHERE id = ?',
          [newAmount, newStatus, sale.credit_transaction_id],
        );
      }
    }
  });
  return correctionId;
};
