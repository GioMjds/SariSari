import * as fflate from 'fflate';

const DOC = 'file:///doc/';
const DEST = `${DOC}SQLiteBackups/receipts_latest.zip`;

// In-memory file system, rebuilt per test.
let store: Map<string, Uint8Array>;

function loadModules() {
  jest.resetModules();
  jest.doMock('expo-file-system', () => {
    class MockFile {
      uri: string;
      name: string;
      constructor(...parts: (string | { uri: string })[]) {
        this.uri = parts
          .map((p, i) => {
            const s = typeof p === 'string' ? p : p.uri;
            return i < parts.length - 1 ? s.replace(/\/+$/, '') : s;
          })
          .join('/');
        this.name = this.uri.split('/').pop() ?? '';
      }
      get exists() {
        return store.has(this.uri);
      }
      create() {
        store.set(this.uri, new Uint8Array());
      }
      write(c: Uint8Array) {
        store.set(this.uri, c);
      }
      async bytes() {
        return store.get(this.uri) as Uint8Array;
      }
      delete() {
        store.delete(this.uri);
      }
      move(dest: MockFile) {
        store.set(dest.uri, store.get(this.uri) as Uint8Array);
        store.delete(this.uri);
      }
    }
    class MockDirectory {
      uri: string;
      constructor(...parts: (string | { uri: string })[]) {
        const joined = parts
          .map((p, i) => {
            const s = typeof p === 'string' ? p : p.uri;
            return i < parts.length - 1 ? s.replace(/\/+$/, '') : s;
          })
          .join('/');
        this.uri = joined.endsWith('/') ? joined : `${joined}/`;
      }
      get exists() {
        return [...store.keys()].some((k) => k.startsWith(this.uri));
      }
      list() {
        return [...store.keys()]
          .filter((k) => k.startsWith(this.uri) && !k.slice(this.uri.length).includes('/'))
          .map((k) => new MockFile(k));
      }
    }
    return {
      File: MockFile,
      Directory: MockDirectory,
      Paths: { document: { uri: 'file:///doc/' } },
    };
  });
  return {
    sidecar: require('@/lib/backup/receiptsSidecar') as typeof import('@/lib/backup/receiptsSidecar'),
    bundle: require('@/lib/backup/bundle') as typeof import('@/lib/backup/bundle'),
  };
}

const bytes = (s: string) => fflate.strToU8(s);

beforeEach(() => {
  store = new Map();
});

describe('writeReceiptsSidecar', () => {
  it('zips live photos, skips unsafe names, leaves no tmp file', async () => {
    store.set(`${DOC}receipts/a.jpg`, bytes('aaa'));
    store.set(`${DOC}receipts/bad name.jpg`, bytes('x'));
    const { sidecar, bundle } = loadModules();

    expect(await sidecar.writeReceiptsSidecar(DEST)).toBe(1);
    expect(store.has(`${DEST}.tmp`)).toBe(false);

    const out = await bundle.extractReceiptsArchive(store.get(DEST) as Uint8Array);
    expect(out.map((r) => r.relativePath)).toEqual(['receipts/a.jpg']);
  });

  it('keeps the last good zip when there are no live photos', async () => {
    store.set(DEST, bytes('previous'));
    const { sidecar } = loadModules();

    expect(await sidecar.writeReceiptsSidecar(DEST)).toBe(0);
    expect(fflate.strFromU8(store.get(DEST) as Uint8Array)).toBe('previous');
  });

  it('restores missing photos and never overwrites existing ones', async () => {
    const { sidecar, bundle } = loadModules();
    store.set(
      DEST,
      await bundle.createReceiptsArchive([
        { relativePath: 'receipts/a.jpg', content: bytes('from-zip-a') },
        { relativePath: 'receipts/b.jpg', content: bytes('from-zip-b') },
      ]),
    );
    store.set(`${DOC}receipts/a.jpg`, bytes('live-a'));

    expect(await sidecar.restoreReceiptsSidecar(DEST)).toBe(1);
    expect(fflate.strFromU8(store.get(`${DOC}receipts/a.jpg`) as Uint8Array)).toBe('live-a');
    expect(fflate.strFromU8(store.get(`${DOC}receipts/b.jpg`) as Uint8Array)).toBe('from-zip-b');
  });

  it('restore returns 0 with no zip and throws on a corrupt zip', async () => {
    const { sidecar } = loadModules();
    expect(await sidecar.restoreReceiptsSidecar(DEST)).toBe(0);

    store.set(DEST, bytes('not a zip'));
    await expect(sidecar.restoreReceiptsSidecar(DEST)).rejects.toThrow(
      'Invalid receipts archive',
    );
  });

  it('replaces an older zip', async () => {
    store.set(DEST, bytes('old'));
    store.set(`${DOC}receipts/b.png`, bytes('bbb'));
    const { sidecar, bundle } = loadModules();

    await sidecar.writeReceiptsSidecar(DEST);
    const out = await bundle.extractReceiptsArchive(store.get(DEST) as Uint8Array);
    expect(out.map((r) => r.relativePath)).toEqual(['receipts/b.png']);
  });
});
