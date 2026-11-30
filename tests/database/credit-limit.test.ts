import { db } from '@/configs/sqlite';
import {
  correctSalePrice,
  getCustomerCreditSummary,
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
  runMigrations,
} from '@/database';
import { getAppSetting, setAppSetting } from '@/database/settings';
import { resetMockDb } from '../__setup__/expo-sqlite-mock';

jest.mock('expo-crypto', () => ({ randomUUID: () => 'uuid' }));

describe('credit limit enforcement', () => {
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
  });

  // Sells `qty` pieces at 10 pesos on credit, optionally with an owner override.
  const creditSale = (qty: number, override = false) =>
    insertSale(
      [{ product_id: productId, quantity: qty, price: 10 }],
      'credit',
      'Test Suki',
      customerId,
      override ? 'owner_discretion' : undefined,
    );

  it('allows credit when the suki has no limit and there is no store default', async () => {
    await expect(creditSale(50)).resolves.toBeGreaterThan(0);
  });

  it('applies the store default limit to a suki without their own', async () => {
    await setAppSetting('default_credit_limit', '100');

    const summary = await getCustomerCreditSummary(customerId);
    expect(summary).toMatchObject({ creditLimit: 100, blockOnExceed: true });

    await expect(creditSale(11)).rejects.toThrow('Credit limit exceeded');
    await expect(creditSale(10)).resolves.toBeGreaterThan(0);
  });

  it('counts the existing balance toward the limit', async () => {
    await setAppSetting('default_credit_limit', '100');
    await creditSale(6);

    await expect(creditSale(5)).rejects.toThrow('Credit limit exceeded');
    await expect(creditSale(4)).resolves.toBeGreaterThan(0);
  });

  it('lets a suki limit override the store default', async () => {
    await setAppSetting('default_credit_limit', '100');
    await db.runAsync('UPDATE customers SET credit_limit = 500 WHERE id = ?', [
      customerId,
    ]);

    await expect(creditSale(50)).resolves.toBeGreaterThan(0);
    await expect(creditSale(1)).rejects.toThrow('Credit limit exceeded');
  });

  it('lets an owner override through', async () => {
    await setAppSetting('default_credit_limit', '100');

    await expect(creditSale(11, true)).resolves.toBeGreaterThan(0);
  });

  it('does not block when the store switch is off', async () => {
    await setAppSetting('default_credit_limit', '100');
    await setAppSetting('block_over_limit', '0');

    await expect(creditSale(11)).resolves.toBeGreaterThan(0);
  });

  it('rolls back a blocked sale: no sale row and no stock change', async () => {
    await setAppSetting('default_credit_limit', '100');

    await expect(creditSale(11)).rejects.toThrow();

    const sales = await db.getFirstAsync<{ n: number }>(
      'SELECT COUNT(*) AS n FROM sales',
    );
    const product = await db.getFirstAsync<{ quantity: number }>(
      'SELECT quantity FROM products WHERE id = ?',
      [productId],
    );
    expect(sales?.n).toBe(0);
    expect(product?.quantity).toBe(500);
  });

  it('ignores a non-positive store default', async () => {
    await setAppSetting('default_credit_limit', '0');

    expect((await getCustomerCreditSummary(customerId))?.creditLimit).toBeNull();
    expect(await getAppSetting('default_credit_limit')).toBe('0');
  });
});

describe('correctSalePrice on a credit sale', () => {
  let productId: number;
  let customerId: number;

  beforeEach(async () => {
    resetMockDb();
    productId = await insertProduct('Bread', 'BR-1', 10, 500, 6);
    customerId = await insertCustomer({ name: 'Test Suki' });
  });

  const ACTOR = {
    actorUser: 'owner',
    witnessUser: null,
    reasonCode: 'misprinted_price',
  };

  it('blocks a price below what the suki already paid and keeps the balance', async () => {
    const saleId = await insertSale(
      [{ product_id: productId, quantity: 10, price: 10 }],
      'credit',
      'Test Suki',
      customerId,
    );
    await insertPayment({
      customer_id: customerId,
      amount: 60,
      payment_method: 'cash',
    });
    const line = await db.getFirstAsync<{ id: number }>(
      'SELECT id FROM sale_items WHERE sale_id = ?',
      [saleId],
    );

    await expect(
      correctSalePrice(saleId, {
        ...ACTOR,
        priceChanges: [{ saleItemId: line!.id, newPrice: 5 }],
      }),
    ).rejects.toThrow('already paid');

    const credit = await db.getFirstAsync<{ amount: number; status: string }>(
      'SELECT amount, status FROM credit_transactions WHERE customer_id = ?',
      [customerId],
    );
    expect(credit).toEqual({ amount: 100, status: 'partial' });
  });

  it('marks the credit paid when the new price equals what was paid', async () => {
    const saleId = await insertSale(
      [{ product_id: productId, quantity: 10, price: 10 }],
      'credit',
      'Test Suki',
      customerId,
    );
    await insertPayment({
      customer_id: customerId,
      amount: 60,
      payment_method: 'cash',
    });
    const line = await db.getFirstAsync<{ id: number }>(
      'SELECT id FROM sale_items WHERE sale_id = ?',
      [saleId],
    );

    await correctSalePrice(saleId, {
      ...ACTOR,
      priceChanges: [{ saleItemId: line!.id, newPrice: 6 }],
    });

    const credit = await db.getFirstAsync<{ amount: number; status: string }>(
      'SELECT amount, status FROM credit_transactions WHERE customer_id = ?',
      [customerId],
    );
    expect(credit).toEqual({ amount: 60, status: 'paid' });
  });
});
