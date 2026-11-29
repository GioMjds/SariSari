jest.mock('expo-print', () => ({}));
jest.mock('expo-sharing', () => ({}));
jest.mock('expo-file-system', () => ({ File: class {}, Paths: {} }));

import { buildSalesExportHtml } from '@/lib/salesExportPdf';
import type { StorePermit } from '@/types/storePermits.types';

const permit = (over: Partial<StorePermit>): StorePermit => ({
  id: 'p1',
  name: 'Mayor Permit',
  permitNumber: null,
  expiresOn: null,
  remindDaysBefore: 30,
  photoPath: null,
  createdAt: '2026-11-29 08:00:00',
  ...over,
});

const now = new Date(2026, 10, 29, 12);
const rows = [
  { month: '2026-10', total: 1200, count: 10 },
  { month: '2026-11', total: 300, count: 2 },
];

describe('buildSalesExportHtml', () => {
  it('lists months, totals, the utang note, and flags the unfinished month', () => {
    const html = buildSalesExportHtml({ storeName: 'Aling Nena', rows, permits: [], now });
    expect(html).toContain('October 2026');
    expect(html).toContain('November 2026 (so far)');
    expect(html).toContain('1,500.00');
    expect(html).toContain('Utang (credit) is not counted');
    expect(html).toContain('not finished yet');
    expect(html).not.toContain('Permits on file');
  });

  it('escapes names and shows permits without photos', () => {
    const html = buildSalesExportHtml({
      storeName: 'A & <B>',
      rows,
      permits: [permit({ name: 'DTI <x>', permitNumber: 'N-1', expiresOn: '2027-01-20' })],
      now,
    });
    expect(html).toContain('A &amp; &lt;B&gt;');
    expect(html).toContain('DTI &lt;x&gt;');
    expect(html).toContain('January 20, 2027');
    expect(html).toContain('Permits on file');
  });
});
