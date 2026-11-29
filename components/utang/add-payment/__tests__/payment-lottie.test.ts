import fs from 'fs';
import path from 'path';

const DIR = path.join(__dirname, '../../../../assets/lottie');
const FILES = ['payment-partial.json', 'payment-cleared.json'];

describe.each(FILES)('%s', (file) => {
  const raw = fs.readFileSync(path.join(DIR, file), 'utf8');
  const json = JSON.parse(raw);

  it('matches the house format of the other success Lotties', () => {
    expect(json).toMatchObject({ fr: 60, ip: 0, op: 96, w: 200, h: 200 });
    expect(json.assets).toEqual([]);
  });

  it('keeps every layer and keyframe inside the timeline', () => {
    for (const layer of json.layers) {
      expect(layer.ty).toBe(4);
      expect(layer.op).toBeLessThanOrEqual(json.op);
    }
    const times = [...raw.matchAll(/"t":(\d+)/g)].map((m) => Number(m[1]));
    expect(Math.max(...times)).toBeLessThanOrEqual(json.op);
  });

  it('stays small enough to bundle', () => {
    expect(Buffer.byteLength(raw)).toBeLessThan(12 * 1024);
  });
});

it('only the cleared ending has confetti and a stamp', () => {
  const names = (file: string) =>
    JSON.parse(fs.readFileSync(path.join(DIR, file), 'utf8')).layers.map(
      (l: { nm: string }) => l.nm,
    );
  expect(names('payment-partial.json')).toContain('badge');
  expect(names('payment-partial.json').some((n: string) => n.startsWith('dot'))).toBe(false);
  expect(names('payment-cleared.json')).toContain('stamp');
});
