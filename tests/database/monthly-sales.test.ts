import { db } from '@/configs/sqlite';
import {
  initCashMovementsView,
  initCashTables,
  initCorrectionsTable,
  initCreditsTable,
  initDigitalServicesTables,
  initFinancialEntriesTable,
  initInventoryTable,
  initProductsTable,
  initSalesTables,
  initSettingsTable,
  initSuppliersTable,
  runMigrations,
} from '@/database';
import { getMonthlySales } from '@/database/reports';
import { resetMockDb } from '../__setup__/expo-sqlite-mock';

const sale = (
  total: number,
  paymentType: 'cash' | 'credit',
  at: Date,
  cancelled = false,
) =>
  db.runAsync(
    `INSERT INTO sales (total, payment_type, timestamp, cancelled_at) VALUES (?, ?, ?, ?)`,
    [total, paymentType, at.toISOString(), cancelled ? at.toISOString() : null],
  );

describe('getMonthlySales', () => {
  beforeAll(async () => {
    await initProductsTable();
    await initInventoryTable();
    await initSalesTables();
    await initCreditsTable();
    await initCorrectionsTable();
    await initSettingsTable();
    await initCashTables();
    await initSuppliersTable();
    await initDigitalServicesTables();
    await initFinancialEntriesTable();
    await runMigrations();
    await initCashMovementsView();
  });
  beforeEach(() => {
    resetMockDb();
  });

  it('sums cash sales per local month and leaves out utang, cancelled, and out of range', async () => {
    await sale(100, 'cash', new Date(2026, 8, 1, 0, 30));
    await sale(50, 'cash', new Date(2026, 8, 30, 23, 30));
    await sale(200, 'cash', new Date(2026, 9, 15, 12));
    await sale(999, 'credit', new Date(2026, 9, 15, 12));
    await sale(777, 'cash', new Date(2026, 9, 16, 12), true);
    await sale(5000, 'cash', new Date(2026, 7, 31, 12));

    const rows = await getMonthlySales(
      new Date(2026, 8, 1),
      new Date(2026, 9, 31, 23, 59, 59, 999),
    );
    expect(rows).toEqual([
      { month: '2026-09', total: 150, count: 2 },
      { month: '2026-10', total: 200, count: 1 },
    ]);
  });
});
