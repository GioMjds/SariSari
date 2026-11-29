import type { Hole, TargetRect } from './types';

export type Placement = 'above' | 'below';

type Size = { width: number; height: number };
type Insets = { top: number; bottom: number };

/** True when the rect has a size and its center is inside the screen (rejects off-screen tabs and scrolled-away items). */
export function isOnScreen(rect: TargetRect, screen: Size): boolean {
  const cx = rect.x + rect.width / 2;
  const cy = rect.y + rect.height / 2;
  return (
    rect.width > 0 &&
    rect.height > 0 &&
    cx >= 0 &&
    cx <= screen.width &&
    cy >= 0 &&
    cy <= screen.height
  );
}

/** True when the rect lies fully inside the vertical band [top, bottom]. */
export function isWithinBand(
  rect: TargetRect,
  top: number,
  bottom: number,
): boolean {
  return rect.y >= top && rect.y + rect.height <= bottom;
}

/** True when a card spanning [top, top + height] covers any hole. */
export function overlapsAny(
  top: number,
  height: number,
  holes: readonly TargetRect[],
): boolean {
  return holes.some((h) => top < h.y + h.height && top + height > h.y);
}

/** Smallest rect that contains every rect. Callers pass at least one. */
export function unionRect(rects: readonly TargetRect[]): TargetRect {
  const x = Math.min(...rects.map((r) => r.x));
  const y = Math.min(...rects.map((r) => r.y));
  const right = Math.max(...rects.map((r) => r.x + r.width));
  const bottom = Math.max(...rects.map((r) => r.y + r.height));
  return { x, y, width: right - x, height: bottom - y };
}

/** Pads and clamps a target into a cutout whose radius never exceeds half its shorter side. */
export function toHole(
  rect: TargetRect,
  padding: number,
  radius: number,
  screen: Size,
): Hole {
  const c = computeCutout(rect, padding, screen);
  return { ...c, radius: Math.min(radius, c.width / 2, c.height / 2) };
}

/** Expands the target by `padding` and clamps the result to the screen. */
export function computeCutout(
  rect: TargetRect,
  padding: number,
  screen: Size,
): TargetRect {
  const x = Math.max(0, rect.x - padding);
  const y = Math.max(0, rect.y - padding);
  const right = Math.min(screen.width, rect.x + rect.width + padding);
  const bottom = Math.min(screen.height, rect.y + rect.height + padding);
  return {
    x,
    y,
    width: Math.max(0, right - x),
    height: Math.max(0, bottom - y),
  };
}

/**
 * Chooses whether the tooltip goes below or above the cutout and returns its `top`.
 * Prefers below; falls back to above; always clamps inside the screen minus safe-area insets and margin.
 */
export function computeTooltipPlacement(
  cutout: TargetRect,
  screenHeight: number,
  tooltipHeight: number,
  margin = 12,
  insets: Insets = { top: 0, bottom: 0 },
): { placement: Placement; top: number } {
  const minTop = margin + insets.top;
  const usableBottom = screenHeight - insets.bottom;
  const maxTop = Math.max(minTop, usableBottom - tooltipHeight - margin);
  const spaceBelow = usableBottom - (cutout.y + cutout.height);

  if (spaceBelow >= tooltipHeight + margin * 2) {
    return {
      placement: 'below',
      top: Math.min(cutout.y + cutout.height + margin, maxTop),
    };
  }

  const aboveTop = cutout.y - margin - tooltipHeight;
  return {
    placement: 'above',
    top: Math.min(Math.max(minTop, aboveTop), maxTop),
  };
}

/**
 * Card `top` for a multi-hole step: centered in the tallest vertical gap between holes,
 * so a step that lights both the top sub-tabs and the bottom tab bar never covers either.
 */
export function placeInGap(
  holes: readonly TargetRect[],
  screenHeight: number,
  cardHeight: number,
  margin = 12,
  insets: Insets = { top: 0, bottom: 0 },
): number {
  const minTop = margin + insets.top;
  const maxBottom = screenHeight - insets.bottom - margin;
  const spans = [...holes]
    .map((h) => [h.y - margin, h.y + h.height + margin] as const)
    .sort((a, b) => a[0] - b[0]);

  const gaps: [number, number][] = [];
  let cursor = minTop;
  for (const [start, end] of spans) {
    if (start > cursor) gaps.push([cursor, start]);
    cursor = Math.max(cursor, end);
  }
  if (maxBottom > cursor) gaps.push([cursor, maxBottom]);

  const best = gaps.reduce<[number, number] | null>(
    (acc, g) => (!acc || g[1] - g[0] > acc[1] - acc[0] ? g : acc),
    null,
  );
  if (!best) return minTop;
  return best[0] + Math.max(0, (best[1] - best[0] - cardHeight) / 2);
}

/** Left offset (inside the card) for the caret so it points at the cutout's center. */
export function computeCaretLeft(
  cutout: TargetRect,
  cardLeft: number,
  cardWidth: number,
  caretSize: number,
  edge = 16,
): number {
  const centered = cutout.x + cutout.width / 2 - cardLeft - caretSize / 2;
  return Math.min(
    Math.max(edge, centered),
    Math.max(edge, cardWidth - caretSize - edge),
  );
}
