import {
  computeCaretLeft,
  computeCutout,
  computeTooltipPlacement,
  isOnScreen,
  isWithinBand,
  overlapsAny,
  placeInGap,
  toHole,
  unionRect,
} from '@/components/guides/layout';

const SCREEN = { width: 400, height: 800 };

describe('computeCutout', () => {
  it('pads the target', () => {
    expect(
      computeCutout({ x: 50, y: 100, width: 100, height: 40 }, 6, SCREEN),
    ).toEqual({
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
    const r = computeTooltipPlacement(cutout, 200, 150, 12, {
      top: 40,
      bottom: 30,
    });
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
    expect(
      computeCaretLeft({ x: 0, y: 0, width: 10, height: 10 }, 16, 368, 14),
    ).toBe(16);
    expect(
      computeCaretLeft({ x: 390, y: 0, width: 10, height: 10 }, 16, 368, 14),
    ).toBe(338);
  });
});

describe('isOnScreen', () => {
  it('accepts a rect whose center is visible', () => {
    expect(isOnScreen({ x: 360, y: 10, width: 60, height: 20 }, SCREEN)).toBe(
      true,
    );
  });

  it('rejects off-screen pages, scrolled-away tabs and empty rects', () => {
    expect(isOnScreen({ x: 420, y: 10, width: 60, height: 20 }, SCREEN)).toBe(
      false,
    );
    expect(isOnScreen({ x: -80, y: 10, width: 60, height: 20 }, SCREEN)).toBe(
      false,
    );
    expect(isOnScreen({ x: 10, y: 10, width: 0, height: 20 }, SCREEN)).toBe(
      false,
    );
  });
});

describe('unionRect', () => {
  it('bounds every rect', () => {
    expect(
      unionRect([
        { x: 10, y: 700, width: 50, height: 60 },
        { x: 300, y: 120, width: 40, height: 30 },
      ]),
    ).toEqual({ x: 10, y: 120, width: 330, height: 640 });
  });
});

describe('toHole', () => {
  it('pads the rect and caps the radius at half the short side', () => {
    const h = toHole({ x: 50, y: 100, width: 100, height: 40 }, 6, 999, SCREEN);
    expect(h).toEqual({ x: 44, y: 94, width: 112, height: 52, radius: 26 });
  });

  it('shrinks with negative padding for adjacent tabs', () => {
    const h = toHole({ x: 0, y: 700, width: 80, height: 68 }, -4, 12, SCREEN);
    expect(h).toEqual({ x: 4, y: 704, width: 72, height: 60, radius: 12 });
  });
});

describe('placeInGap', () => {
  it('centers the card between a top hole and a bottom hole without covering either', () => {
    const top = { x: 20, y: 100, width: 80, height: 40 };
    const bottom = { x: 0, y: 720, width: 400, height: 60 };
    const cardHeight = 150;
    const cardTop = placeInGap([top, bottom], 800, cardHeight);
    expect(cardTop).toBeGreaterThanOrEqual(top.y + top.height);
    expect(cardTop + cardHeight).toBeLessThanOrEqual(bottom.y);
  });
});

describe('overlapsAny', () => {
  const holes = [{ x: 0, y: 700, width: 400, height: 60 }];
  it('detects a card covering a hole', () => {
    expect(overlapsAny(650, 100, holes)).toBe(true);
  });
  it('allows a card that only touches the hole edge', () => {
    expect(overlapsAny(540, 160, holes)).toBe(false);
  });
});

describe('isWithinBand', () => {
  it('needs the whole rect inside the band', () => {
    const rect = { x: 0, y: 600, width: 100, height: 80 };
    expect(isWithinBand(rect, 100, 700)).toBe(true);
    expect(isWithinBand(rect, 100, 650)).toBe(false);
    expect(isWithinBand(rect, 620, 900)).toBe(false);
  });
});
