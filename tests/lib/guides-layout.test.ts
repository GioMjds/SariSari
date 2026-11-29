import {
  computeCaretLeft,
  computeCutout,
  computeTooltipPlacement,
} from '@/components/guides/layout';

const SCREEN = { width: 400, height: 800 };

describe('computeCutout', () => {
  it('pads the target', () => {
    expect(computeCutout({ x: 50, y: 100, width: 100, height: 40 }, 6, SCREEN)).toEqual({
      x: 44,
      y: 94,
      width: 112,
      height: 52,
    });
  });

  it('clamps to the screen edges', () => {
    const c = computeCutout({ x: 2, y: 2, width: 500, height: 900 }, 6, SCREEN);
    expect(c).toEqual({ x: 0, y: 0, width: 400, height: 800 });
  });
});

describe('computeTooltipPlacement', () => {
  const tooltipHeight = 150;

  it('prefers below when there is room', () => {
    const cutout = { x: 0, y: 100, width: 100, height: 40 };
    const r = computeTooltipPlacement(cutout, SCREEN.height, tooltipHeight);
    expect(r).toEqual({ placement: 'below', top: 152 });
  });

  it('goes above when there is no room below', () => {
    const cutout = { x: 0, y: 700, width: 100, height: 40 };
    const r = computeTooltipPlacement(cutout, SCREEN.height, tooltipHeight);
    expect(r.placement).toBe('above');
    expect(r.top).toBe(700 - 12 - tooltipHeight);
  });

  it('keeps the tooltip inside the safe area', () => {
    const cutout = { x: 0, y: 10, width: 100, height: 40 };
    const r = computeTooltipPlacement(cutout, 200, 150, 12, { top: 40, bottom: 30 });
    // Too small to fit: the top clamp (margin + top inset) wins.
    expect(r.top).toBe(52);
  });
});

describe('computeCaretLeft', () => {
  const cutout = { x: 200, y: 0, width: 100, height: 40 };

  it('centers on the cutout', () => {
    expect(computeCaretLeft(cutout, 16, 368, 14)).toBe(250 - 16 - 7);
  });

  it('stays inside the card edges', () => {
    expect(computeCaretLeft({ x: 0, y: 0, width: 10, height: 10 }, 16, 368, 14)).toBe(16);
    expect(computeCaretLeft({ x: 390, y: 0, width: 10, height: 10 }, 16, 368, 14)).toBe(338);
  });
});
