import { format } from 'date-fns';
import {
  createDigitalTransaction,
  createWallet,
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
  listDigitalTransactions,
  listWallets,
  runMigrations,
  voidDigitalTransaction,
} from '@/database';
import { removeReceiptFile, saveStagedReceipt } from '@/lib/receipt-storage';
import { phoneSearchTail } from '@/lib/digitalServices';
import { walletTypeForProvider } from '@/lib/walletProviders';
import { errorMessage } from '@/components/services/eServicesFormat';
import { ERR_NO_FLOAT, ERR_VOID_BELOW_ZERO } from '@/lib/digitalServices';
import type { Pesos } from '@/lib/money';
import { resetMockDb } from '../__setup__/expo-sqlite-mock';

let mockUuid = 0;
jest.mock('expo-crypto', () => ({ randomUUID: () => `uuid-${++mockUuid}` }));
jest.mock('@/lib/receipt-storage', () => ({
  saveStagedReceipt: jest.fn(
    async (_src: string, name: string) => `receipts/${name}`,
  ),
  removeReceiptFile: jest.fn(async () => {}),
}));

const TODAY = format(new Date(), 'yyyy-MM-dd');
const pesos = (n: number) => n as Pesos;

describe('e-services records', () => {
  let walletId: number;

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
  });
  beforeEach(async () => {
    resetMockDb();
    jest.clearAllMocks();
    mockUuid = 0;
    const wallet = await createWallet({
      name: 'GCash',
      walletType: 'gcash',
      openingBalance: pesos(5000),
    });
    walletId = wallet.id;
  });

  const cashIn = (extra: object = {}) =>
    createDigitalTransaction({
      walletId,
      transactionType: 'cash_in',
      principalAmount: pesos(500),
      serviceFee: pesos(10),
      customerPhone: '0917 123 4567',
      proofUri: 'file:///shot.jpg',
      ...extra,
    });

  it('requires phone and screenshot for cash-in', async () => {
    await expect(cashIn({ proofUri: null })).rejects.toThrow('screenshot');
    await expect(cashIn({ customerPhone: ' ' })).rejects.toThrow('phone');
    expect(saveStagedReceipt).not.toHaveBeenCalled();
  });

  it('requires phone but not screenshot for e-load', async () => {
    const base = {
      walletId,
      transactionType: 'eload' as const,
      principalAmount: pesos(100),
    };
    await expect(createDigitalTransaction(base)).rejects.toThrow('phone');
    await expect(
      createDigitalTransaction({ ...base, customerPhone: '09171234567' }),
    ).resolves.toBeGreaterThan(0);
  });

  it('needs no phone or screenshot for float and adjustments', async () => {
    await expect(
      createDigitalTransaction({
        walletId,
        transactionType: 'replenish',
        principalAmount: pesos(200),
      }),
    ).resolves.toBeGreaterThan(0);
    await expect(
      createDigitalTransaction({
        walletId,
        transactionType: 'adjustment',
        principalAmount: pesos(50),
        adjustmentDelta: -50,
      }),
    ).resolves.toBeGreaterThan(0);
  });

  it('stores the screenshot path and updates the wallet', async () => {
    await cashIn();
    const [row] = await listDigitalTransactions(TODAY, TODAY);
    expect(row?.proofPath).toBe('receipts/proof-uuid-1.jpg');
    const [wallet] = await listWallets();
    expect(wallet?.currentBalance).toBe(4500);
  });

  it('removes the screenshot file when the insert fails', async () => {
    await expect(cashIn({ principalAmount: pesos(9000) })).rejects.toThrow(
      'Not enough float',
    );
    expect(removeReceiptFile).toHaveBeenCalledWith(
      'receipts/proof-uuid-1.jpg',
    );
  });

  it('finds records by phone in any common format', async () => {
    await cashIn();
    await cashIn({ customerPhone: '09981112222' });
    for (const q of ['09171234567', '+63 917 123 4567', '917123', '0917 123']) {
      const rows = await listDigitalTransactions(TODAY, TODAY, undefined, q);
      expect(rows).toHaveLength(1);
      expect(rows[0]?.customerPhone).toBe('0917 123 4567');
    }
    expect(await listDigitalTransactions(TODAY, TODAY)).toHaveLength(2);
    expect(
      await listDigitalTransactions(TODAY, TODAY, undefined, 'abc'),
    ).toHaveLength(2);
  });

  it('keeps the screenshot when a record is voided', async () => {
    const id = await cashIn();
    await voidDigitalTransaction(id);
    const [row] = await listDigitalTransactions(TODAY, TODAY);
    expect(row?.voidedAt).not.toBeNull();
    expect(row?.proofPath).toBe('receipts/proof-uuid-1.jpg');
    expect(removeReceiptFile).not.toHaveBeenCalled();
  });
});

describe('phoneSearchTail', () => {
  it('drops the 0 and 63 prefixes and keeps digits only', () => {
    expect(phoneSearchTail('0917 123 4567')).toBe('9171234567');
    expect(phoneSearchTail('+63 917-123-4567')).toBe('9171234567');
    expect(phoneSearchTail('abc')).toBeNull();
    expect(phoneSearchTail('')).toBeNull();
  });
});

describe('wallet providers and e-load network', () => {
  beforeEach(() => {
    resetMockDb();
    mockUuid = 0;
  });

  it('maps provider keys to the stored wallet type', () => {
    expect(walletTypeForProvider('gcash')).toBe('gcash');
    expect(walletTypeForProvider('maya')).toBe('maya');
    expect(walletTypeForProvider('bdo')).toBe('bank');
    expect(walletTypeForProvider('smart')).toBe('telco_load');
    expect(walletTypeForProvider(null)).toBe('other');
  });

  it('stores the wallet provider and the e-load network', async () => {
    const wallet = await createWallet({
      name: 'Load',
      walletType: 'telco_load',
      provider: 'smart',
      openingBalance: pesos(1000),
    });
    expect(wallet.provider).toBe('smart');
    const base = {
      walletId: wallet.id,
      principalAmount: pesos(50),
      customerPhone: '09171234567',
      network: 'globe',
    };
    await createDigitalTransaction({ ...base, transactionType: 'eload' });
    const [row] = await listDigitalTransactions(TODAY, TODAY);
    expect(row?.network).toBe('globe');
    expect(row?.walletProvider).toBe('smart');
  });

  it('ignores network on non e-load records', async () => {
    const wallet = await createWallet({
      name: 'GCash',
      walletType: 'gcash',
      provider: 'gcash',
      openingBalance: pesos(5000),
    });
    await createDigitalTransaction({
      walletId: wallet.id,
      transactionType: 'cash_in',
      principalAmount: pesos(500),
      customerPhone: '09171234567',
      proofUri: 'file:///shot.jpg',
      network: 'smart',
    });
    const [row] = await listDigitalTransactions(TODAY, TODAY);
    expect(row?.network).toBeNull();
  });
});

describe('errorMessage', () => {
  const t = (key: string) => `t:${key}`;

  it('translates known database errors and passes others through', () => {
    expect(errorMessage(new Error(ERR_NO_FLOAT), t, 'f')).toBe('t:errorNoFloat');
    expect(errorMessage(new Error(ERR_VOID_BELOW_ZERO), t, 'f')).toBe(
      't:errorVoidBelowZero',
    );
    expect(errorMessage(new Error('Wallet not found'), t, 'f')).toBe(
      'Wallet not found',
    );
    expect(errorMessage('boom', t, 'f')).toBe('t:f');
  });

  it('matches what the database actually throws', async () => {
    resetMockDb();
    const wallet = await createWallet({
      name: 'GCash',
      walletType: 'gcash',
      openingBalance: pesos(100),
    });
    const err = await createDigitalTransaction({
      walletId: wallet.id,
      transactionType: 'cash_in',
      principalAmount: pesos(500),
      customerPhone: '09171234567',
      proofUri: 'file:///shot.jpg',
    }).catch((e: unknown) => e);
    expect(errorMessage(err, t, 'f')).toBe('t:errorNoFloat');
  });
});
