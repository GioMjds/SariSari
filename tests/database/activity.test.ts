import { db } from '@/configs/sqlite';
import {
  getRecentActivity,
  nextActivityCursor,
  initCashTables,
  initCorrectionsTable,
  initCreditsTable,
  initDigitalServicesTables,
  initFinancialEntriesTable,
  initInventoryTable,
  initProductsTable,
  initSalesTables,
  initSettingsTable,
  runMigrations,
} from '@/database';
import { resetMockDb } from '../__setup__/expo-sqlite-mock';

// Mixed formats on purpose: ISO, SQLite UTC text and epoch ms all live in the real tables.
const seed = async () => {
  await db.runAsync("INSERT INTO products (name, sku, price, quantity) VALUES ('Bread', 'BR-1', 10, 5)");
  await db.runAsync("INSERT INTO customers (name) VALUES ('Aling Nena')");
  await db.runAsync(
    "INSERT INTO sales (total, payment_type, timestamp) VALUES (100, 'cash', '2026-12-03T01:00:00.000Z')",
  );
  await db.runAsync(
    "INSERT INTO payments (customer_id, amount, date) VALUES (1, 50, '2026-12-03T02:00:00.000Z')",
  );
  await db.runAsync(
    "INSERT INTO inventory_transactions (product_id, type, quantity, timestamp) VALUES (1, 'restock', 12, '2026-12-03 03:00:00')",
  );
  await db.runAsync(
    "INSERT INTO inventory_transactions (product_id, type, quantity, timestamp) VALUES (1, 'sale', 1, '2026-12-03 03:30:00')",
  );
  await db.runAsync(
    "INSERT INTO financial_entries (id, entry_type, amount, business_date, expense_category, created_at, updated_at) VALUES ('e1', 'owner_drawing', 20, '2026-12-03', NULL, ?, ?)",
    [Date.parse('2026-12-03T04:00:00.000Z'), Date.parse('2026-12-03T04:00:00.000Z')],
  );
  await db.runAsync(
    "INSERT INTO sale_corrections (sale_id, kind, actor_reason_code, actor_user, sale_total, created_at) VALUES (1, 'void', 'x', 'owner', 100, '2026-12-03 05:00:00')",
  );
};

describe('getRecentActivity', () => {
  beforeAll(async () => {
    await initProductsTable();
    await initInventoryTable();
    await initSalesTables();
    await initCreditsTable();
    await initCorrectionsTable();
    await initSettingsTable();
    await initCashTables();
    await initFinancialEntriesTable();
    await initDigitalServicesTables();
    await runMigrations();
  });
  beforeEach(async () => {
    resetMockDb();
    await seed();
  });

  it('merges every source newest first and skips sale stock moves', async () => {
    const items = await getRecentActivity(10);
    expect(items.map((i) => i.kind)).toEqual([
      'correction',
      'cash',
      'stock',
      'payment',
      'sale',
    ]);
  });

  it('cuts to the limit after merging', async () => {
    const items = await getRecentActivity(2);
    expect(items.map((i) => i.kind)).toEqual(['correction', 'cash']);
  });

  it('filters by kind and signs amounts', async () => {
    const [cash] = await getRecentActivity(5, 'cash');
    expect(cash).toMatchObject({ kind: 'cash', amount: -20, subtype: 'owner_drawing' });
    const [payment] = await getRecentActivity(5, 'payment');
    expect(payment).toMatchObject({ amount: 50, label: 'Aling Nena', targetId: 1 });
    const [stock] = await getRecentActivity(5, 'stock');
    expect(stock).toMatchObject({ quantity: 12, label: 'Bread' });
  });

  it('pages with a cursor and drops no row that shares the cursor time', async () => {
    // Two rows at the exact same second as the first page boundary.
    await db.runAsync(
      "INSERT INTO inventory_transactions (product_id, type, quantity, timestamp) VALUES (1, 'restock', 1, '2026-12-03 05:00:00')",
    );
    const all = await getRecentActivity(50);
    const first = await getRecentActivity(2);
    const second = await getRecentActivity(2, 'all', nextActivityCursor(first)!);
    const third = await getRecentActivity(2, 'all', nextActivityCursor(second)!);
    expect([...first, ...second, ...third].map((i) => i.key)).toEqual(
      all.map((i) => i.key),
    );
  });

  it('orders a space-format payment against ISO rows by real time', async () => {
    await db.runAsync(
      "INSERT INTO payments (customer_id, amount, date) VALUES (1, 70, '2026-12-03 06:00:00')",
    );
    const [newest] = await getRecentActivity(1);
    expect(newest).toMatchObject({ kind: 'payment', amount: 70 });
  });

  it('carries the expense category and note on cash rows', async () => {
    await db.runAsync(
      "INSERT INTO financial_entries (id, entry_type, amount, business_date, expense_category, note, created_at, updated_at) VALUES ('e2', 'expense', 30, '2026-12-03', 'transport', ' Jeep fare ', ?, ?)",
      [Date.parse('2026-12-03T07:00:00.000Z'), Date.parse('2026-12-03T07:00:00.000Z')],
    );
    const [row] = await getRecentActivity(1, 'cash');
    expect(row).toMatchObject({ category: 'transport', label: 'Jeep fare', amount: -30 });
  });
});
