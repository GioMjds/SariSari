import type { TargetRect } from '@/components/guides';

/** SVG path for a rounded rectangle; the radius shrinks to fit small rects. */
export function roundedRectPath({ x, y, width, height }: TargetRect, radius: number): string {
  'worklet';
  const r = Math.max(0, Math.min(radius, width / 2, height / 2));
  const right = x + width;
  const bottom = y + height;
  return (
    `M${x + r} ${y}H${right - r}A${r} ${r} 0 0 1 ${right} ${y + r}` +
    `V${bottom - r}A${r} ${r} 0 0 1 ${right - r} ${bottom}` +
    `H${x + r}A${r} ${r} 0 0 1 ${x} ${bottom - r}` +
    `V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`
  );
}

/** A frame-sized rectangle with a rounded hole; fill it with fillRule="evenodd". */
export function cutoutPath(
  frame: { width: number; height: number },
  hole: TargetRect,
  radius: number,
): string {
  'worklet';
  return `M0 0H${frame.width}V${frame.height}H0Z${roundedRectPath(hole, radius)}`;
}
