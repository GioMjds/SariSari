import AsyncStorage from '@react-native-async-storage/async-storage';
import { GUIDES } from '@/components/guides/registry';
import en from '../../locales/en/guides.json';
import tl from '../../locales/tl/guides.json';
import {
  guideStorageKey,
  hasSeenGuide,
  markGuideSeen,
  resetGuide,
} from '@/components/guides/storage';

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.restoreAllMocks();
});

describe('guide storage', () => {
  it('versions the key so a bump re-shows the guide', () => {
    expect(guideStorageKey('pos', 1)).toBe('guide:pos:v1');
    expect(guideStorageKey('pos', 2)).not.toBe(guideStorageKey('pos', 1));
  });

  it('is unseen until marked, then seen, then unseen after reset', async () => {
    await expect(hasSeenGuide('pos')).resolves.toBe(false);
    await markGuideSeen('pos');
    await expect(hasSeenGuide('pos')).resolves.toBe(true);
    await resetGuide('pos');
    await expect(hasSeenGuide('pos')).resolves.toBe(false);
  });

  it('fails closed (seen) when storage throws', async () => {
    jest.spyOn(AsyncStorage, 'getItem').mockRejectedValueOnce(new Error('boom'));
    await expect(hasSeenGuide('receipts')).resolves.toBe(true);
  });
});

const lookup = (tree: unknown, path: string): unknown =>
  path.split('.').reduce<unknown>((node, key) => (node as Record<string, unknown> | undefined)?.[key], tree);

describe('guide copy', () => {
  it.each([
    ['en', en],
    ['tl', tl],
  ])('has a title and body in %s for every step', (_lng, tree) => {
    for (const guide of Object.values(GUIDES)) {
      for (const step of guide.steps) {
        expect(typeof lookup(tree, `${step.targetId}.title`)).toBe('string');
        expect(typeof lookup(tree, `${step.targetId}.body`)).toBe('string');
      }
    }
  });
});

describe('registry', () => {
  it('gives every step a target id prefixed by a known screen area', () => {
    for (const [id, guide] of Object.entries(GUIDES)) {
      expect(guide.steps.length).toBeGreaterThan(0);
      for (const step of guide.steps) {
        expect(step.targetId.startsWith(id.split('.')[0]!)).toBe(true);
      }
    }
  });
});
