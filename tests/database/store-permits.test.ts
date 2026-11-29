import {
  archivePermit,
  createPermit,
  groupPermits,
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
  listPermits,
  permitStatus,
  runMigrations,
  updatePermit,
} from '@/database';
import { resetMockDb } from '../__setup__/expo-sqlite-mock';

let mockUuid = 0;
jest.mock('expo-crypto', () => ({ randomUUID: () => `permit-${++mockUuid}` }));

describe('groupPermits', () => {
  it('puts expired before expiring, then ok, then no expiry', () => {
    const p = (id: string, expiresOn: string | null) => ({
      id,
      name: id,
      permitNumber: null,
      expiresOn,
      remindDaysBefore: 30,
      photoPath: null,
      createdAt: '2026-11-29 08:00:00',
    });
    const g = groupPermits(
      [p('soon', '2026-12-10'), p('past', '2026-11-01'), p('later', '2027-06-01'), p('none', null)],
      '2026-11-29',
    );
    expect(g.attention.map((x) => x.id)).toEqual(['past', 'soon']);
    expect(g.ok.map((x) => x.id)).toEqual(['later']);
    expect(g.noExpiry.map((x) => x.id)).toEqual(['none']);
    expect(g.expiredCount).toBe(1);
  });
});

describe('permitStatus', () => {
  const today = '2026-11-29';

  it('handles no expiry, ok, expiring, and expired', () => {
    expect(permitStatus(null, 30, today)).toBe('no_expiry');
    expect(permitStatus('2027-03-01', 30, today)).toBe('ok');
    expect(permitStatus('2026-12-29', 30, today)).toBe('expiring');
    expect(permitStatus('2026-11-29', 30, today)).toBe('expiring');
    expect(permitStatus('2026-11-28', 30, today)).toBe('expired');
  });

  it('treats 0 reminder days as expiring only on the day', () => {
    expect(permitStatus('2026-11-30', 0, today)).toBe('ok');
    expect(permitStatus('2026-11-29', 0, today)).toBe('expiring');
  });
});

describe('store permits', () => {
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

  it('creates and lists permits, soonest expiry first, no-expiry last', async () => {
    await createPermit({ name: 'Mayor Permit', expiresOn: '2027-01-20' });
    await createPermit({ name: 'DTI Business Name' });
    await createPermit({
      name: 'Barangay Clearance',
      permitNumber: ' BC-12 ',
      expiresOn: '2026-12-31',
      remindDaysBefore: 14,
      photoPath: 'receipts/barangay.jpg',
    });

    const list = await listPermits();
    expect(list.map((p) => p.name)).toEqual([
      'Barangay Clearance',
      'Mayor Permit',
      'DTI Business Name',
    ]);
    expect(list[0]).toMatchObject({
      permitNumber: 'BC-12',
      remindDaysBefore: 14,
      photoPath: 'receipts/barangay.jpg',
    });
    expect(list[1]!.remindDaysBefore).toBe(30);
  });

  it('rejects bad input', async () => {
    await expect(createPermit({ name: '  ' })).rejects.toThrow('name is required');
    await expect(createPermit({ name: 'X', expiresOn: '2026-13-45' })).rejects.toThrow('YYYY-MM-DD');
    await expect(createPermit({ name: 'X', expiresOn: '01/02/2027' })).rejects.toThrow('YYYY-MM-DD');
    await expect(createPermit({ name: 'X', remindDaysBefore: -1 })).rejects.toThrow('Reminder days');
    await expect(createPermit({ name: 'X', photoPath: '../etc/passwd' })).rejects.toThrow('photo path');
  });

  it('updates a permit and archives it out of the list', async () => {
    const id = await createPermit({ name: 'BIR Registration' });
    await updatePermit(id, { name: 'BIR Registration', permitNumber: '123', expiresOn: '2027-06-01' });
    expect((await listPermits())[0]).toMatchObject({ permitNumber: '123', expiresOn: '2027-06-01' });

    await archivePermit(id);
    expect(await listPermits()).toEqual([]);
    await expect(updatePermit(id, { name: 'BIR Registration' })).rejects.toThrow('not found');
  });
});
