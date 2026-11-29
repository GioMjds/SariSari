import AsyncStorage from '@react-native-async-storage/async-storage';
import { GUIDES, stepsOf, type GuideId } from '@/components/guides/registry';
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
    jest
      .spyOn(AsyncStorage, 'getItem')
      .mockRejectedValueOnce(new Error('boom'));
    await expect(hasSeenGuide('receipts')).resolves.toBe(true);
  });
});

const lookup = (tree: unknown, path: string): unknown =>
  path
    .split('.')
    .reduce<unknown>(
      (node, key) => (node as Record<string, unknown> | undefined)?.[key],
      tree,
    );

describe('guide copy', () => {
  it.each([
    ['en', en],
    ['tl', tl],
  ])(
    'has a title and body in %s for every step, including "your turn"',
    (_lng, tree) => {
      for (const id of Object.keys(GUIDES) as GuideId[]) {
        for (const step of stepsOf(id)) {
          expect(typeof lookup(tree, `${step.key}.title`)).toBe('string');
          expect(typeof lookup(tree, `${step.key}.body`)).toBe('string');
        }
      }
    },
  );
});

describe('registry', () => {
  it('always ends on a "your turn" step lit on the first action', () => {
    for (const id of Object.keys(GUIDES) as GuideId[]) {
      const steps = stepsOf(id);
      const last = steps[steps.length - 1]!;
      expect(last.end).toBe(true);
      expect(last.key).toBe(`${id}.yourTurn`);
      expect(steps.filter((s) => s.end)).toHaveLength(1);
    }
  });

  it('never spotlights the first action on an earlier step', () => {
    for (const guide of Object.values(GUIDES)) {
      const action = 'firstAction' in guide ? guide.firstAction : undefined;
      if (!action) continue;
      for (const step of guide.steps) {
        expect(step.targets as readonly string[]).not.toContain(action);
      }
    }
  });

  it('gives every step at least one target', () => {
    for (const guide of Object.values(GUIDES)) {
      for (const step of guide.steps)
        expect(step.targets.length).toBeGreaterThan(0);
    }
  });
});
