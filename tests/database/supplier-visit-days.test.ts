import { db } from '@/configs/sqlite';
import {
  createSupplier,
  getSupplier,
  initSuppliersTable,
  runMigrations,
  updateSupplier,
} from '@/database';
import { resetMockDb } from '../__setup__/expo-sqlite-mock';

let mockUuid = 0;
jest.mock('expo-crypto', () => ({ randomUUID: () => `supplier-${++mockUuid}` }));

const TUE_FRI = (1 << 2) | (1 << 5);

describe('supplier visit days', () => {
  beforeEach(async () => {
    resetMockDb();
    await initSuppliersTable();
  });

  it('stores the weekday bitmask and defaults to null', async () => {
    const withDays = await createSupplier({ name: 'Coke agent', contact: null, notes: null, visitDays: TUE_FRI });
    const without = await createSupplier({ name: 'Palengke', contact: null, notes: null });
    expect((await getSupplier(withDays.id))?.visitDays).toBe(TUE_FRI);
    expect((await getSupplier(without.id))?.visitDays).toBeNull();
  });

  it('updates and clears the visit days without touching other fields', async () => {
    const s = await createSupplier({ name: 'Agent', contact: '0917', notes: null, visitDays: TUE_FRI });
    await updateSupplier(s.id, { visitDays: 1 << 3 });
    expect(await getSupplier(s.id)).toMatchObject({ visitDays: 1 << 3, contact: '0917' });
    await updateSupplier(s.id, { visitDays: null });
    expect((await getSupplier(s.id))?.visitDays).toBeNull();
  });

  it('migration v36 adds the column once to an older table', async () => {
    await db.execAsync(`
      DROP TABLE IF EXISTS suppliers;
      CREATE TABLE suppliers (id TEXT PRIMARY KEY, name TEXT NOT NULL, created_at INTEGER NOT NULL);
      PRAGMA user_version = 35;
    `);
    await runMigrations();
    await runMigrations();
    const cols = await db.getAllAsync<{ name: string }>('PRAGMA table_info(suppliers)');
    expect(cols.filter((c) => c.name === 'visit_days')).toHaveLength(1);
    const [row] = await db.getAllAsync<{ user_version: number }>('PRAGMA user_version');
    expect(row?.user_version).toBe(36);
  });
});
