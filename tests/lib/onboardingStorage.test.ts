import AsyncStorage from '@react-native-async-storage/async-storage';
import { createFlowState, flowReducer } from '@/lib/onboardingFlow';
import {
  clearOnboardingProgress,
  loadOnboardingProgress,
  loadOnboardingState,
  saveOnboardingProgress,
} from '@/lib/onboardingStorage';

const NAMES = { softdrinks: 'Softdrinks', bigas: 'Bigas' };

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe('onboarding progress storage', () => {
  it('resumes on the same screen with the same sandbox after a restart', async () => {
    let state = createFlowState(NAMES);
    state = flowReducer(state, {
      type: 'advance',
      from: { step: 'welcome', subStep: 'greet' },
    });
    state = flowReducer(state, {
      type: 'sandbox',
      op: { type: 'addProduct', name: 'Kape', price: 10, stock: 25 },
    });
    await saveOnboardingProgress(state);

    const restored = await loadOnboardingProgress();
    expect(restored).toEqual(state);

    // The restored state keeps working with the reducer.
    const next = flowReducer(restored!, {
      type: 'advance',
      from: { step: 'welcome', subStep: 'intro' },
    });
    expect(next.subStep).toBe('askName');
  });

  it('never writes the completed flag the entry gate and owner auth read', async () => {
    await saveOnboardingProgress(createFlowState(NAMES));
    expect(await loadOnboardingState()).toBeNull();
  });

  it('returns null for no progress, broken JSON, or an old shape', async () => {
    expect(await loadOnboardingProgress()).toBeNull();

    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    await AsyncStorage.setItem('onboarding_progress_v2', '{not json');
    expect(await loadOnboardingProgress()).toBeNull();
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();

    await AsyncStorage.setItem(
      'onboarding_progress_v2',
      JSON.stringify({ step: { kind: 'beat' } }),
    );
    expect(await loadOnboardingProgress()).toBeNull();
  });

  it('never saves a completed run, so a kill before finish can be retried', async () => {
    const running = createFlowState(NAMES);
    await saveOnboardingProgress(running);
    await saveOnboardingProgress({ ...running, completed: true });
    expect(await loadOnboardingProgress()).toEqual(running);
  });

  it('clear removes saved progress', async () => {
    await saveOnboardingProgress(createFlowState(NAMES));
    await clearOnboardingProgress();
    expect(await loadOnboardingProgress()).toBeNull();
  });
});
