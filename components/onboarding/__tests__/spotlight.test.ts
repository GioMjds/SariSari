import { createFlowState, flowReducer, type OnboardingFlowState } from '@/lib/onboardingFlow';
import { cutoutPath, roundedRectPath } from '../cutoutPath';
import { TARGET, targetFor } from '../stageScript';

describe('roundedRectPath', () => {
  it('draws a rounded rect, shrinking the radius to half the shorter side', () => {
    expect(roundedRectPath({ x: 10, y: 10, width: 40, height: 20 }, 12)).toBe(
      'M20 10H40A10 10 0 0 1 50 20V20A10 10 0 0 1 40 30H20A10 10 0 0 1 10 20V20A10 10 0 0 1 20 10Z',
    );
  });

  it('keeps the full radius when the rect is large enough', () => {
    expect(roundedRectPath({ x: 0, y: 0, width: 100, height: 48 }, 12)).toBe(
      'M12 0H88A12 12 0 0 1 100 12V36A12 12 0 0 1 88 48H12A12 12 0 0 1 0 36V12A12 12 0 0 1 12 0Z',
    );
  });

  it('draws square corners for an empty rect', () => {
    expect(roundedRectPath({ x: 5, y: 5, width: 0, height: 0 }, 12)).toBe(
      'M5 5H5A0 0 0 0 1 5 5V5A0 0 0 0 1 5 5H5A0 0 0 0 1 5 5V5A0 0 0 0 1 5 5Z',
    );
  });
});

describe('cutoutPath', () => {
  it('outlines the frame, then the hole, for an evenodd fill', () => {
    const hole = { x: 16, y: 8, width: 328, height: 96 };
    expect(cutoutPath({ width: 360, height: 300 }, hole, 12)).toBe(
      `M0 0H360V300H0Z${roundedRectPath(hole, 12)}`,
    );
  });
});

describe('targetFor', () => {
  const start = createFlowState({ softdrinks: 'S', bigas: 'B' });
  const advance = (s: OnboardingFlowState) => flowReducer(s, { type: 'advance', from: s });

  it('lights the store name field only while Sari asks for it', () => {
    let state = start;
    const seen: (string | null)[] = [];
    while (state.step === 'welcome') {
      seen.push(targetFor(state));
      state = advance(state);
    }
    // greet, intro, askName, confirmName, ready: only askName lights a target.
    expect(seen).toEqual([null, null, TARGET.storeName, null, null]);
  });

  it('has no target on story sub-steps', () => {
    expect(targetFor(start)).toBeNull();
  });
});
