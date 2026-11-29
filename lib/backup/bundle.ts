import * as fflate from 'fflate';
import { canonicalReceiptPathOrThrow } from '@/lib/receipt-storage';

export interface ManifestFileItem {
  relativePath: string;
  byteSize: number;
}

export interface BackupManifest {
  version: number;
  createdAt: number;
  files: ManifestFileItem[];
}

export interface ReceiptFileItem {
  relativePath: string;
  content: Uint8Array;
}

const assertCanonicalReceiptPath = (relativePath: string): void => {
  canonicalReceiptPathOrThrow(relativePath);
};

const zipAsync = (data: Record<string, Uint8Array>): Promise<Uint8Array> =>
  new Promise<Uint8Array>((resolve, reject) => {
    fflate.zip(data, (err, out) => (err ? reject(err) : resolve(out)));
  });

// Keeps only canonical receipts/<basename> entries; anything else is dropped.
const pickReceipts = (
  unzipped: Record<string, Uint8Array>,
): ReceiptFileItem[] => {
  const receipts: ReceiptFileItem[] = [];
  for (const key of Object.keys(unzipped)) {
    if (!key.startsWith('receipts/')) continue;
    try {
      assertCanonicalReceiptPath(key);
    } catch {
      continue;
    }
    const content = unzipped[key];
    if (!content) continue;
    receipts.push({ relativePath: key, content });
  }
  return receipts;
};

export async function createBackupBundle(
  dbBuffer: Uint8Array,
  receipts: ReceiptFileItem[],
): Promise<Uint8Array> {
  const manifest: BackupManifest = {
    version: 1,
    createdAt: Date.now(),
    files: [
      { relativePath: 'sarisari.db', byteSize: dbBuffer.byteLength },
      ...receipts.map((r) => {
        assertCanonicalReceiptPath(r.relativePath);
        return {
          relativePath: r.relativePath,
          byteSize: r.content.byteLength,
        };
      }),
    ],
  };

  const manifestJson = JSON.stringify(manifest, null, 2);
  const zipData: Record<string, Uint8Array> = {
    'manifest.json': fflate.strToU8(manifestJson),
    'sarisari.db': dbBuffer,
  };

  for (const r of receipts) {
    assertCanonicalReceiptPath(r.relativePath);
    zipData[r.relativePath] = r.content;
  }

  return zipAsync(zipData);
}

export async function extractBackupBundle(
  zipBuffer: Uint8Array,
): Promise<{
  manifest: BackupManifest;
  dbBuffer: Uint8Array;
  receipts: ReceiptFileItem[];
}> {
  return new Promise((resolve, reject) => {
    fflate.unzip(zipBuffer, (err, unzipped) => {
      if (err) return reject(new Error('Invalid backup archive'));

      const manifestBytes = unzipped['manifest.json'];
      const dbBytes = unzipped['sarisari.db'];

      if (!manifestBytes || !dbBytes) {
        return reject(new Error('Archive missing manifest.json or database file'));
      }

      const manifestText = fflate.strFromU8(manifestBytes);
      const manifest: BackupManifest = JSON.parse(manifestText);

      resolve({ manifest, dbBuffer: dbBytes, receipts: pickReceipts(unzipped) });
    });
  });
}

/** Photos-only archive for the receipts sidecar backup (ADR-008). */
export async function createReceiptsArchive(
  receipts: ReceiptFileItem[],
): Promise<Uint8Array> {
  const manifest: BackupManifest = {
    version: 1,
    createdAt: Date.now(),
    files: receipts.map((r) => ({
      relativePath: canonicalReceiptPathOrThrow(r.relativePath),
      byteSize: r.content.byteLength,
    })),
  };

  const zipData: Record<string, Uint8Array> = {
    'manifest.json': fflate.strToU8(JSON.stringify(manifest, null, 2)),
  };
  for (const r of receipts) zipData[r.relativePath] = r.content;

  return zipAsync(zipData);
}

export async function extractReceiptsArchive(
  zipBuffer: Uint8Array,
): Promise<ReceiptFileItem[]> {
  return new Promise((resolve, reject) => {
    fflate.unzip(zipBuffer, (err, unzipped) => {
      if (err) return reject(new Error('Invalid receipts archive'));
      if (!unzipped['manifest.json']) {
        return reject(new Error('Receipts archive missing manifest.json'));
      }
      resolve(pickReceipts(unzipped));
    });
  });
}
