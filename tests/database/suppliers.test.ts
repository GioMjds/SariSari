import {
  createEmptiesType,
  createSupplier,
  getSupplier,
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
  supplierHasHistory,
  updateSupplier,
} from '@/database';
import { resetMockDb } from '../__setup__/expo-sqlite-mock';

let mockUuid = 0;
jest.mock('expo-crypto', () => ({ randomUUID: () => `supplier-${++mockUuid}` }));

describe('suppliers', () => {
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

  it('stores phone and email separately and updates only the email', async () => {
    const s = await createSupplier({
      name: 'Agent',
      contact: '09171234567',
      email: 'orders@agent.ph',
      notes: null,
    });
    await updateSupplier(s.id, { email: 'sales@agent.ph' });
    const saved = await getSupplier(s.id);
    expect(saved?.contact).toBe('09171234567');
    expect(saved?.email).toBe('sales@agent.ph');
  });

  it('defaults email to null when omitted', async () => {
    const s = await createSupplier({ name: 'No Email', contact: null, notes: null });
    expect((await getSupplier(s.id))?.email).toBeNull();
  });

  it('reports history once an empties type references the supplier', async () => {
    const s = await createSupplier({ name: 'Bottler', contact: null, notes: null });
    expect(await supplierHasHistory(s.id)).toBe(false);
    await createEmptiesType(s.id, '1L bottle', 10);
    expect(await supplierHasHistory(s.id)).toBe(true);
  });
});
