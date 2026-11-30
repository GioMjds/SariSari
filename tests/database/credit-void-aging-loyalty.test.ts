import { db } from '@/configs/sqlite';
import {
  getCustomer,
  getCustomerInsights,
  initCashTables,
  initCorrectionsTable,
  initCreditsTable,
  initInventoryTable,
  initProductsTable,
  initSalesTables,
  initSettingsTable,
  insertCustomer,
  insertPayment,
  insertProduct,
  insertSale,
  refundSale,
  runMigrations,
  voidSale,
} from '@/database';
import { getAgingBuckets } from '@/database/reports';
import { getCurrentLocalTimestamp } from '@/utils/timezone';
import { resetMockDb } from '../__setup__/expo-sqlite-mock';

jest.mock('expo-crypto', () => ({ randomUUID: () => 'uuid' }));

const actor = {
  actorUser: 'owner',
  witnessUser: null,
  reasonCode: 'mistake',
};

describe('voiding a credit sale that was already paid', () => {
  let productId: number;
  let customerId: number;

  beforeAll(async () => {
    await initProductsTable();
    await initInventoryTable();
    await initSalesTables();
    await initCreditsTable();
    await initCorrectionsTable();
    await initSettingsTable();
    await initCashTables();
    await runMigrations();
  });
  beforeEach(async () => {
    resetMockDb();
    productId = await insertProduct('Bread', 'BR-1', 10, 500, 6);
    customerId = await insertCustomer({ name: 'Test Suki' });
    await db.runAsync(
      `INSERT INTO cash_sessions (id, business_date, opening_cash, status, opening_timestamp, created_at, updated_at)
       VALUES ('s1', substr(?, 1, 10), 0, 'open', ?, 0, 0)`,
      [getCurrentLocalTimestamp(), getCurrentLocalTimestamp()],
    );
  });

  // A 100 peso credit sale, 40 pesos of it paid.
  const paidCreditSale = async (method: 'cash' | 'other' = 'cash') => {
    const saleId = await insertSale(
      [{ product_id: productId, quantity: 10, price: 10 }],
      'credit',
      'Test Suki',
      customerId,
    );
    await insertPayment({
      customer_id: customerId,
      amount: 40,
      payment_method: method,
    });
    return saleId;
  };

  it('removes the payment and refunds the cash', async () => {
    const saleId = await paidCreditSale();

    await voidSale(saleId, actor);

    const payments = await db.getAllAsync('SELECT * FROM payments');
    expect(payments).toHaveLength(0);
    const credit = await db.getFirstAsync<{
      status: string;
      amount_paid: number;
    }>('SELECT status, amount_paid FROM credit_transactions');
    expect(credit).toMatchObject({ status: 'cancelled', amount_paid: 0 });
    const refund = await db.getFirstAsync<{ amount: number }>(
      "SELECT amount FROM cash_entries WHERE type = 'cash_refund'",
    );
    expect(refund?.amount).toBe(40);
    expect((await getCustomer(customerId))?.outstanding_balance).toBe(0);
  });

  it('refunds no cash for a payment that was not cash', async () => {
    const saleId = await paidCreditSale('other');

    await refundSale(saleId, { ...actor, reasonCode: 'returned_other' });

    expect(await db.getAllAsync('SELECT * FROM payments')).toHaveLength(0);
    expect(await db.getAllAsync('SELECT * FROM cash_entries')).toHaveLength(0);
  });

  it('keeps the part of a payment that went to another credit', async () => {
    const first = await insertSale(
      [{ product_id: productId, quantity: 3, price: 10 }],
      'credit',
      'Test Suki',
      customerId,
    );
    await insertSale(
      [{ product_id: productId, quantity: 5, price: 10 }],
      'credit',
      'Test Suki',
      customerId,
    );
    // Oldest first: 30 clears the first credit, 20 goes to the second.
    await insertPayment({
      customer_id: customerId,
      amount: 50,
      payment_method: 'cash',
    });

    await voidSale(first, actor);

    const payment = await db.getFirstAsync<{ amount: number }>(
      'SELECT amount FROM payments',
    );
    expect(payment?.amount).toBe(20);
    expect((await getCustomer(customerId))?.outstanding_balance).toBe(30);
  });
});

describe('aging by due date', () => {
  beforeAll(async () => {
    await initCreditsTable();
    await runMigrations();
  });
  beforeEach(async () => {
    resetMockDb();
    await insertCustomer({ name: 'Test Suki' });
  });

  const credit = (
    amount: number,
    dueDaysAgo: number | null,
    status = 'unpaid',
  ) =>
    db.runAsync(
      `INSERT INTO credit_transactions (customer_id, amount, status, amount_paid, date, due_date)
       VALUES (1, ?, ?, 0, date('now', 'localtime', '-60 days'),
               CASE WHEN ? IS NULL THEN NULL ELSE date('now', 'localtime', ? || ' days') END)`,
      [
        amount,
        status,
        dueDaysAgo,
        dueDaysAgo === null ? null : `${-dueDaysAgo}`,
      ],
    );

  it('buckets by days past due, not by sale age', async () => {
    await credit(100, -5); // due in 5 days
    await credit(200, 3);
    await credit(300, 20);
    await credit(400, 45);
    await credit(500, 45, 'cancelled');

    const buckets = await getAgingBuckets();

    expect(buckets.map((b) => b.amount)).toEqual([100, 200, 300, 400]);
  });

  it('falls back to the sale date when there is no due date', async () => {
    await credit(100, null);

    const buckets = await getAgingBuckets();

    expect(buckets[3]?.amount).toBe(100);
  });
});

describe('loyalty from real credit history', () => {
  beforeAll(async () => {
    await initCreditsTable();
    await runMigrations();
  });
  beforeEach(async () => {
    resetMockDb();
    await insertCustomer({ name: 'Test Suki' });
  });

  const credit = (amount: number, status: string) =>
    db.runAsync(
      `INSERT INTO credit_transactions (customer_id, amount, status, amount_paid, date)
       VALUES (1, ?, ?, ?, date('now', 'localtime'))`,
      [amount, status, status === 'paid' ? amount : 0],
    );

  it('counts paid credits and skips cancelled ones', async () => {
    await credit(200, 'paid');
    await credit(200, 'paid');
    await credit(200, 'unpaid');
    await credit(9000, 'cancelled');

    const customer = await getCustomer(1);
    expect(customer).toMatchObject({
      credit_count: 3,
      lifetime_credits: 600,
      loyalty_tier: 'regular',
    });

    const insights = await getCustomerInsights();
    expect(insights.averageOrderValue).toBe(200);
    expect(insights.creditRecoveryRate).toBe(67);
    expect(insights.topSpenders[0]?.total_spent).toBe(600);
  });

  it('is new with no credit and not a fake average', async () => {
    const insights = await getCustomerInsights();
    expect(insights.averageOrderValue).toBe(0);
    expect(insights.loyaltyDistribution.new).toBe(1);
  });
});
