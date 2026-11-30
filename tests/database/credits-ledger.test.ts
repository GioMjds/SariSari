import { db } from '@/configs/sqlite';
import {
  deletePayment,
  getAllCustomers,
  getCollectionQueue,
  getCustomerCreditSummary,
  getOutstandingBalance,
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
  insertCreditTransaction,
  insertCustomer,
  insertPayment,
  runMigrations,
} from '@/database';
import { resetMockDb } from '../__setup__/expo-sqlite-mock';

jest.mock('expo-crypto', () => ({ randomUUID: () => 'uuid' }));

// Local calendar day, offset from today, as YYYY-MM-DD (matches stored due dates).
const day = (offset: number) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

describe('credits ledger', () => {
  let customerId: number;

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
  beforeEach(async () => {
    resetMockDb();
    customerId = await insertCustomer({ name: 'Test Suki' });
  });

  const credit = (amount: number, due_date: string | null = null) =>
    insertCreditTransaction({ customer_id: customerId, amount, due_date });
  const pay = (amount: number, extra: object = {}) =>
    insertPayment({
      customer_id: customerId,
      amount,
      payment_method: 'cash',
      ...extra,
    });

  it('pays the oldest credit first (FIFO)', async () => {
    const first = await credit(100);
    const second = await credit(200);

    await pay(150);

    const rows = await db.getAllAsync<{ id: number; amount_paid: number; status: string }>(
      'SELECT id, amount_paid, status FROM credit_transactions ORDER BY id',
    );
    expect(rows).toEqual([
      { id: first, amount_paid: 100, status: 'paid' },
      { id: second, amount_paid: 50, status: 'partial' },
    ]);
    expect(await getOutstandingBalance(customerId)).toBe(150);
  });

  it('rejects a zero, negative or over-balance payment', async () => {
    await credit(100);

    await expect(pay(0)).rejects.toThrow('greater than zero');
    await expect(pay(-5)).rejects.toThrow('greater than zero');
    await expect(pay(101)).rejects.toThrow('more than the balance');
    expect(await getOutstandingBalance(customerId)).toBe(100);
  });

  it('rejects a targeted payment above that credit balance', async () => {
    const id = await credit(100);
    await credit(500);

    await expect(pay(101, { credit_transaction_id: id })).rejects.toThrow(
      'more than the balance',
    );
  });

  it('does not count a cancelled credit as owed', async () => {
    const voided = await credit(300, day(-5));
    await credit(100);
    await db.runAsync(
      "UPDATE credit_transactions SET status = 'cancelled' WHERE id = ?",
      [voided],
    );

    expect(await getOutstandingBalance(customerId)).toBe(100);
    const summary = await getCustomerCreditSummary(customerId);
    expect(summary?.balance).toBe(100);
    expect(summary?.isOverdue).toBe(false);
    const queue = await getCollectionQueue();
    expect(queue[0]!.balance).toBe(100);
    expect(queue[0]!.overdueDays).toBe(0);
  });

  it('keeps a cancelled credit cancelled when a payment on it is deleted', async () => {
    const id = await credit(100);
    const paymentId = await pay(40, { credit_transaction_id: id });
    await db.runAsync(
      "UPDATE credit_transactions SET status = 'cancelled' WHERE id = ?",
      [id],
    );

    await deletePayment(paymentId);

    const row = await db.getFirstAsync<{ status: string }>(
      'SELECT status FROM credit_transactions WHERE id = ?',
      [id],
    );
    expect(row?.status).toBe('cancelled');
  });

  it('uses the oldest past-due credit for overdue days everywhere', async () => {
    await credit(100, day(-3));
    await credit(100, day(-10));
    await credit(100, day(5));

    const summary = await getCustomerCreditSummary(customerId);
    const queue = await getCollectionQueue();

    expect(summary?.overdueDays).toBe(10);
    expect(summary?.isOverdue).toBe(true);
    expect(queue[0]!.overdueDays).toBe(10);
    expect(queue[0]!.bucket).toBe('overdue');
  });

  it('tags a suki overdue in the list once a due date has passed', async () => {
    await credit(100, day(-2));

    const [row] = await getAllCustomers();

    expect(row?.tag).toBe('overdue');
  });

  it('does not tag a suki overdue before the due date', async () => {
    await credit(100, day(3));

    const [row] = await getAllCustomers();

    expect(row?.tag).not.toBe('overdue');
  });

  it('is not overdue on the due date itself', async () => {
    await credit(100, day(0));

    const summary = await getCustomerCreditSummary(customerId);

    expect(summary?.isOverdue).toBe(false);
  });
});
