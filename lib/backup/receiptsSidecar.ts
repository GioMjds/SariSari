import { Directory, File, Paths } from 'expo-file-system';
import { ensureReceiptDir, isCanonicalReceiptPath } from '@/lib/receipt-storage';
import {
  createReceiptsArchive,
  extractReceiptsArchive,
  type ReceiptFileItem,
} from './bundle';

/** Reads every canonical photo in the live receipts/ folder. */
export async function readLiveReceipts(): Promise<ReceiptFileItem[]> {
  const dir = new Directory(Paths.document, 'receipts');
  if (!dir.exists) return [];
  const out: ReceiptFileItem[] = [];
  for (const item of dir.list()) {
    if (!(item instanceof File)) continue;
    const relativePath = `receipts/${item.name}`;
    if (!isCanonicalReceiptPath(relativePath)) continue;
    out.push({ relativePath, content: await item.bytes() });
  }
  return out;
}

/**
 * Writes the photos zip to `destPath` and returns how many photos it holds.
 * Returns 0 and leaves the last good zip alone when there are no live photos,
 * so a restore that lost photos cannot wipe the only photo backup.
 */
export async function writeReceiptsSidecar(destPath: string): Promise<number> {
  const receipts = await readLiveReceipts();
  if (receipts.length === 0) return 0;

  const zip = await createReceiptsArchive(receipts);
  const tmp = new File(`${destPath}.tmp`);
  tmp.create({ overwrite: true });
  tmp.write(zip);

  const dest = new File(destPath);
  if (dest.exists) dest.delete();
  tmp.move(dest);
  return receipts.length;
}

/**
 * Adds photos from the zip at `zipPath` that are missing from receipts/.
 * Existing files are never overwritten, so a failure part-way loses nothing.
 * Returns the number restored, or 0 when the zip does not exist.
 */
export async function restoreReceiptsSidecar(zipPath: string): Promise<number> {
  const zipFile = new File(zipPath);
  if (!zipFile.exists) return 0;

  const photos = await extractReceiptsArchive(await zipFile.bytes());
  await ensureReceiptDir();

  let restored = 0;
  for (const photo of photos) {
    const target = new File(Paths.document, photo.relativePath);
    if (target.exists) continue;
    target.create();
    target.write(photo.content);
    restored += 1;
  }
  return restored;
}
