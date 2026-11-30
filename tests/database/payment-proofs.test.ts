import {
  deletePayment,
  getPaymentProofs,
  getPaymentsByCustomer,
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
import { removeReceiptFile, saveStagedReceipt } from '@/lib/receipt-storage';
import { resetMockDb } from '../__setup__/expo-sqlite-mock';

let mockUuid = 0;
jest.mock('expo-crypto', () => ({ randomUUID: () => `uuid-${++mockUuid}` }));
jest.mock('@/lib/receipt-storage', () => ({
  saveStagedReceipt: jest.fn(async (_src: string, name: string) => `receipts/${name}`),
  removeReceiptFile: jest.fn(async () => {}),
}));

describe('payment proofs', () => {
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
    jest.clearAllMocks();
    customerId = await insertCustomer({ name: 'Test Suki' });
    // Payments are capped at the balance owed, so give the suki some utang.
    await insertCreditTransaction({ customer_id: customerId, amount: 1000 });
  });

  const pay = (extra: object) =>
    insertPayment({
      customer_id: customerId,
      amount: 100,
      payment_method: 'cash',
      ...extra,
    });

  it('rejects bank transfer without a channel or without proof', async () => {
    await expect(
      pay({ payment_method: 'bank_transfer', proofUris: ['file:///a.jpg'] }),
    ).rejects.toThrow('bank or e-wallet');
    await expect(
      pay({ payment_method: 'bank_transfer', channel: 'gcash' }),
    ).rejects.toThrow('proof image');
    expect(await getPaymentsByCustomer(customerId)).toEqual([]);
  });

  it('stores channel and proofs for a bank transfer', async () => {
    const id = await pay({
      payment_method: 'bank_transfer',
      channel: ' gcash ',
      proofUris: ['file:///a.jpg', 'file:///b.jpg'],
    });

    const [payment] = await getPaymentsByCustomer(customerId);
    expect(payment).toMatchObject({ id, channel: 'gcash', proof_count: 2 });
    expect(await getPaymentProofs(id)).toHaveLength(2);
  });

  it('allows cash with zero or some proofs and ignores any channel', async () => {
    await pay({});
    const id = await pay({ channel: 'gcash', proofUris: ['file:///a.jpg'] });

    const payments = await getPaymentsByCustomer(customerId);
    expect(payments.every((p) => p.channel === null)).toBe(true);
    expect(await getPaymentProofs(id)).toHaveLength(1);
  });

  it('rejects proofs on other payments and more than 5 images', async () => {
    await expect(
      pay({ payment_method: 'other', proofUris: ['file:///a.jpg'] }),
    ).rejects.toThrow('only for cash and bank transfer');
    await expect(
      pay({ proofUris: Array(6).fill('file:///a.jpg') }),
    ).rejects.toThrow('At most 5');
  });

  it('removes copied files when the insert fails', async () => {
    await expect(
      pay({ customer_id: 9999, proofUris: ['file:///a.jpg'] }),
    ).rejects.toThrow();
    expect(saveStagedReceipt).toHaveBeenCalledTimes(1);
    expect(removeReceiptFile).toHaveBeenCalledTimes(1);
  });

  it('deleting a payment removes its proof rows and files', async () => {
    const id = await pay({ proofUris: ['file:///a.jpg', 'file:///b.jpg'] });

    await deletePayment(id);

    expect(await getPaymentProofs(id)).toEqual([]);
    expect(removeReceiptFile).toHaveBeenCalledTimes(2);
  });
});
