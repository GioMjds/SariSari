import { SEED_SALES } from '@/constants/onboardingDay';
import {
  createDaySeed,
  dayReducer,
  firstUnfinishedBeat,
  isLowStock,
  scriptFor,
  type DayState,
} from '@/lib/onboardingDay';

const play = (state: DayState, beat: Parameters<typeof scriptFor>[0]) =>
  scriptFor(beat).reduce(dayReducer, state);

describe('onboardingDay', () => {
  it('seeds earlier sales and a low Kopiko shelf', () => {
    const seed = createDaySeed();
    expect(seed.sales.total).toBe(SEED_SALES.total);
    expect(isLowStock(seed.products.kopiko.stock)).toBe(true);
    expect(firstUnfinishedBeat(seed)).toBe('utang');
  });

  it('utang script logs Aling Nena balance and finishes the beat', () => {
    const done = play(createDaySeed(), 'utang');
    expect(done.beatDone.utang).toBe(true);
    expect(done.sukiBalances.nena).toBe(64);
    expect(done.sales.utangOut).toBe(64);
    expect(firstUnfinishedBeat(done)).toBe('close');
  });

  it('close payment is rejected before any utang exists', () => {
    const seed = createDaySeed();
    expect(play(seed, 'close')).toBe(seed);
  });

  it('close payment lowers the balance after the utang sale', () => {
    const done = play(play(createDaySeed(), 'utang'), 'close');
    expect(done.beatDone.close).toBe(true);
    expect(done.sukiBalances.nena).toBe(24);
  });

  it('restock raises Kopiko stock and finishes the day', () => {
    let state = play(createDaySeed(), 'utang');
    state = play(state, 'close');
    state = play(state, 'restock');
    expect(state.products.kopiko.stock).toBe(27);
    expect(firstUnfinishedBeat(state)).toBeNull();
  });
});
