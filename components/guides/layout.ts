import type { TargetRect } from './types';

export type Placement = 'above' | 'below';

type Size = { width: number; height: number };
type Insets = { top: number; bottom: number };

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
