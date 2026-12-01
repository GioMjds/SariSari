import AsyncStorage from '@react-native-async-storage/async-storage';
import onboardingEn from '../../locales/en/onboarding.json';
import onboardingTl from '../../locales/tl/onboarding.json';
import i18n from '@/lib/i18n';
import { createFlowState, flowReducer, SUB_STEPS } from '@/lib/onboardingFlow';
import { startOnboarding } from '@/lib/onboardingStart';
import { saveOnboardingProgress } from '@/lib/onboardingStorage';

// Mirrors the private key in lib/i18n.ts.
const LANGUAGE_KEY = 'sarisari_language_preference';

const bigasName = (state: Awaited<ReturnType<typeof startOnboarding>>) =>
  state.sandbox.products.find((p) => p.id === 2)?.name;

beforeEach(async () => {
  await AsyncStorage.clear();
  await i18n.changeLanguage('en');
});

describe('startOnboarding', () => {
  it('switches a first run to Tagalog and seeds Tagalog names', async () => {
    const state = await startOnboarding(false);
    expect(await AsyncStorage.getItem(LANGUAGE_KEY)).toBe('tl');
    expect(i18n.language).toBe('tl');
    expect(state.step).toBe('welcome');
    expect(bigasName(state)).toBe('Bigas (1 kilo)');
  });

  it('keeps a language the owner already chose', async () => {
    await AsyncStorage.setItem(LANGUAGE_KEY, 'en');
    const state = await startOnboarding(false);
    expect(i18n.language).toBe('en');
    expect(bigasName(state)).toBe('Rice (1 kilo)');
  });

  it('resumes saved progress', async () => {
    const saved = flowReducer(createFlowState({ softdrinks: 'S', bigas: 'B' }), {
      type: 'advance',
      from: { step: 'welcome', subStep: 'greet' },
    });
    await saveOnboardingProgress(saved);
    expect(await startOnboarding(false)).toEqual(saved);
  });

  it('never reads progress or changes the language in a preview', async () => {
    const saved = flowReducer(createFlowState({ softdrinks: 'S', bigas: 'B' }), {
      type: 'advance',
      from: { step: 'welcome', subStep: 'greet' },
    });
    await saveOnboardingProgress(saved);
    const state = await startOnboarding(true);
    expect(state.subStep).toBe('greet');
    expect(await AsyncStorage.getItem(LANGUAGE_KEY)).toBeNull();
    expect(i18n.language).toBe('en');
  });
});

describe('onboarding locales', () => {
  // Flattens nested keys to dotted paths with their text.
  const flat = (o: object, prefix = ''): Record<string, string> =>
    Object.entries(o).reduce<Record<string, string>>((acc, [k, v]) => {
      const key = prefix + k;
      return typeof v === 'string' ? { ...acc, [key]: v } : { ...acc, ...flat(v, `${key}.`) };
    }, {});
  const en = flat(onboardingEn);
  const tl = flat(onboardingTl);

  it('has a bubble line for every sub-step', () => {
    const needed = [
      ...Object.entries(SUB_STEPS).flatMap(([step, subs]) =>
        subs.map((sub) => `lines.${step}.${sub}`),
      ),
      'lines.welcome.confirmNameBlank',
      'lines.finish.celebrateSkipped',
    ];
    for (const k of needed) {
      expect(en).toHaveProperty([k]);
      expect(tl).toHaveProperty([k]);
    }
  });

  it('en and tl define the same keys and interpolation variables', () => {
    expect(Object.keys(tl).sort()).toEqual(Object.keys(en).sort());
    const vars = (s = '') => (s.match(/{{\w+}}/g) ?? []).sort();
    for (const k of Object.keys(en)) expect(vars(tl[k])).toEqual(vars(en[k]));
  });
});
