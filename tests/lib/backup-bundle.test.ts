import * as fflate from 'fflate';
import {
  createBackupBundle,
  createReceiptsArchive,
  extractBackupBundle,
  extractReceiptsArchive,
} from '@/lib/backup/bundle';

const bytes = (s: string) => fflate.strToU8(s);

describe('receipts archive', () => {
  it('round-trips photos', async () => {
    const zip = await createReceiptsArchive([
      { relativePath: 'receipts/a.jpg', content: bytes('aaa') },
      { relativePath: 'receipts/b.png', content: bytes('bbbb') },
    ]);
    const out = await extractReceiptsArchive(zip);
    expect(out.map((r) => r.relativePath).sort()).toEqual([
      'receipts/a.jpg',
      'receipts/b.png',
    ]);
    expect(fflate.strFromU8(out.find((r) => r.relativePath === 'receipts/b.png')!.content)).toBe('bbbb');
  });

  it('round-trips an empty set', async () => {
    const out = await extractReceiptsArchive(await createReceiptsArchive([]));
    expect(out).toEqual([]);
  });

  it('refuses a non-canonical path on create', async () => {
    await expect(
      createReceiptsArchive([
        { relativePath: 'receipts/../evil.jpg', content: bytes('x') },
      ]),
    ).rejects.toThrow('Invalid receipt path');
  });

  it('drops non-canonical entries on extract', async () => {
    const zip = await new Promise<Uint8Array>((resolve, reject) =>
      fflate.zip(
        {
          'manifest.json': bytes('{}'),
          'receipts/ok.jpg': bytes('ok'),
          'receipts/sub/nested.jpg': bytes('no'),
          'other/file.jpg': bytes('no'),
        },
        (err, data) => (err ? reject(err) : resolve(data)),
      ),
    );
    const out = await extractReceiptsArchive(zip);
    expect(out.map((r) => r.relativePath)).toEqual(['receipts/ok.jpg']);
  });

  it('rejects garbage and an archive without a manifest', async () => {
    await expect(extractReceiptsArchive(bytes('not a zip'))).rejects.toThrow(
      'Invalid receipts archive',
    );
    const noManifest = await new Promise<Uint8Array>((resolve, reject) =>
      fflate.zip({ 'receipts/a.jpg': bytes('a') }, (err, data) =>
        err ? reject(err) : resolve(data),
      ),
    );
    await expect(extractReceiptsArchive(noManifest)).rejects.toThrow(
      'missing manifest.json',
    );
  });
});

describe('full bundle (unchanged behaviour)', () => {
  it('still round-trips db plus receipts', async () => {
    const zip = await createBackupBundle(bytes('db'), [
      { relativePath: 'receipts/a.jpg', content: bytes('a') },
    ]);
    const out = await extractBackupBundle(zip);
    expect(fflate.strFromU8(out.dbBuffer)).toBe('db');
    expect(out.receipts).toHaveLength(1);
  });
});
