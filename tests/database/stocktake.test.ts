import { db } from '../../configs/sqlite';
import { getActiveSession, startSession } from '../../database/stocktake';
import { resetMockDb } from '../__setup__/expo-sqlite-mock';

let mockSeq = 0;
jest.mock('expo-crypto', () => ({ randomUUID: () => `session-${++mockSeq}` }));

describe('startSession', () => {
  beforeAll(async () => {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS stocktake_sessions (
        id TEXT PRIMARY KEY,
        started_at TEXT NOT NULL,
        ended_at TEXT,
        status TEXT NOT NULL CHECK(status IN ('in_progress', 'completed', 'abandoned')),
        note TEXT,
        total_products_counted INTEGER NOT NULL DEFAULT 0,
        total_variance_pesos INTEGER NOT NULL DEFAULT 0,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );
    `);
  });

  beforeEach(() => resetMockDb());

  it('keeps one open session when started twice at once', async () => {
    const [a, b] = await Promise.all([startSession(), startSession()]);
    expect(a).toBe(b);
    const rows = await db.getAllAsync(`SELECT id FROM stocktake_sessions`);
    expect(rows).toHaveLength(1);
    expect((await getActiveSession())?.id).toBe(a);
  });

  it('starts a new session after the previous one is closed', async () => {
    const first = await startSession();
    await db.runAsync(
      `UPDATE stocktake_sessions SET status = 'abandoned' WHERE id = ?`,
      [first],
    );
    expect(await startSession()).not.toBe(first);
  });
});
