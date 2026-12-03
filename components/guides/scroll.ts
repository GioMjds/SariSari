import type { TargetRect, ViewInstance } from './types';

/** What a screen hands to useScreenGuide: a ref to its ScrollView, FlatList or RefreshableScrollView. */
export type ScrollRef = { readonly current: unknown };

/** Window rect of a view, or null when it is missing or has no size yet. */
export function measureNode(
  node: ViewInstance | null | undefined,
): Promise<TargetRect | null> {
  if (!node) return Promise.resolve(null);
  return new Promise((resolve) =>
    node.measureInWindow((x, y, width, height) =>
      resolve(width === 0 && height === 0 ? null : { x, y, width, height }),
    ),
  );
}

type ScrollViewLike = {
  scrollTo: (options: { y: number; animated?: boolean }) => void;
  getInnerViewRef?: () => unknown;
  measureInWindow?: ViewInstance['measureInWindow'];
};

// FlatList exposes its ScrollView through getScrollResponder(); a ScrollView returns itself.
function resolveScrollView(host: unknown): ScrollViewLike | null {
  const h = host as { getScrollResponder?: () => unknown } | null;
  const sv = (h?.getScrollResponder?.() ?? h) as Partial<ScrollViewLike> | null;
  return sv && typeof sv.scrollTo === 'function'
    ? (sv as ScrollViewLike)
    : null;
}

/** Window rect of the scroll viewport, or null when the host cannot be measured. */
export function measureScrollViewport(
  host: unknown,
): Promise<TargetRect | null> {
  const sv = resolveScrollView(host);
  if (!sv?.measureInWindow) return Promise.resolve(null);
  return new Promise((resolve) =>
    sv.measureInWindow!((x, y, width, height) =>
      resolve(width > 0 && height > 0 ? { x, y, width, height } : null),
    ),
  );
}

/**
 * Scrolls so `node` sits `margin` below the top of the viewport.
 * Resolves false when `node` is not inside this scroll view (tabs, fixed headers), so callers can move on.
 */
export function scrollNodeIntoView(
  host: unknown,
  node: ViewInstance | null,
  margin: number,
): Promise<boolean> {
  const sv = resolveScrollView(host);
  const inner = sv?.getInnerViewRef?.();
  if (!sv || !inner || !node) return Promise.resolve(false);
  return new Promise((resolve) => {
    try {
      node.measureLayout(
        inner as Parameters<ViewInstance['measureLayout']>[0],
        (_x, y) => {
          sv.scrollTo({ y: Math.max(0, y - margin), animated: true });
          resolve(true);
        },
        () => resolve(false),
      );
    } catch {
      resolve(false);
    }
  });
}
