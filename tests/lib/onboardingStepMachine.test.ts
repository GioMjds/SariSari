import {
  READY_INDEX,
  PROFILE_INDEX,
  TOTAL_STEPS,
  back,
  indexOf,
  next,
  skipToProfile,
  stepAt,
} from '@/lib/onboardingStepMachine';

describe('onboardingStepMachine', () => {
  it('orders beats first, then profile, then ready', () => {
    expect(stepAt(0)).toEqual({ kind: 'beat', beat: 'utang' });
    expect(stepAt(1)).toEqual({ kind: 'beat', beat: 'close' });
    expect(stepAt(2)).toEqual({ kind: 'beat', beat: 'restock' });
    expect(stepAt(PROFILE_INDEX)).toEqual({ kind: 'profile' });
    expect(stepAt(READY_INDEX)).toEqual({ kind: 'ready' });
    expect(TOTAL_STEPS).toBe(5);
  });

  it('round-trips indexOf and stepAt', () => {
    for (let i = 0; i < TOTAL_STEPS; i += 1) {
      expect(indexOf(stepAt(i))).toBe(i);
    }
  });

  it('walks forward and back, clamped at both ends', () => {
    expect(next({ kind: 'beat', beat: 'restock' })).toEqual({ kind: 'profile' });
    expect(next({ kind: 'ready' })).toEqual({ kind: 'ready' });
    expect(back({ kind: 'ready' })).toEqual({ kind: 'profile' });
    const first = { kind: 'beat', beat: 'utang' } as const;
    expect(back(first)).toEqual(first);
  });

  it('skip lands on the profile, not ready', () => {
    expect(skipToProfile()).toEqual({ kind: 'profile' });
  });
});
