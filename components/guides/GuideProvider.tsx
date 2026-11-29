import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  BackHandler,
  Dimensions,
  StyleSheet,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { GuideOverlay } from './GuideOverlay';
import { isOnScreen, isWithinBand, toHole } from './layout';
import { GUIDES, stepsOf, type GuideId } from './registry';
import { markGuideSeen } from './storage';
import {
  measureScrollViewport,
  scrollNodeIntoView,
  type ScrollRef,
} from './scroll';
import type { Hole, TargetEntry, TargetRect, ViewInstance } from './types';

const MEASURE_RETRY_MS = 50;
const MEASURE_MAX_ATTEMPTS = 20; // ~1s before missing targets are given up on
const SCROLL_SETTLE_MS = 350;
const SCROLL_MARGIN = 24;

type Session = { id: GuideId; index: number };
/** What the overlay currently draws; kept while the next step measures so the dim never flickers. */
type Shown = { index: number; holes: Hole[]; scrolling?: boolean };
type Size = { width: number; height: number };
/** A measured target in overlay coordinates; `visible` is false when its center is off-screen. */
type Hit = { entry: TargetEntry; rect: TargetRect; visible: boolean };

type GuideContextValue = {
  /** Returns an unregister function. Used by <GuideTarget>. */
  registerTarget: (targetId: string, entry: TargetEntry) => () => void;
  /** Called by <GuideTarget> on touch end; ends the guide when the lit first-action target is tapped. */
  touched: (targetId: string) => void;
  /** Starts a guide. Ignored if one is already running. */
  start: (id: GuideId) => void;
  /** Closes the guide without marking it as seen (e.g. the screen lost focus). */
  stop: (id: GuideId) => void;
  /** Lets a guide scroll its screen so a hidden target comes into view. Returns an unregister function. */
  registerScroller: (id: GuideId, ref: ScrollRef) => () => void;
};

const GuideContext = createContext<GuideContextValue | null>(null);

export function useGuide(): GuideContextValue {
  const ctx = useContext(GuideContext);
  if (!ctx) {
    throw new Error(
      'useGuide must be used inside <GuideProvider>. Wrap your root layout.',
    );
  }
  return ctx;
}

/** Null outside the provider, so shared chrome (tab bars) still renders in isolated tests. */
export function useOptionalGuide(): GuideContextValue | null {
  return useContext(GuideContext);
}

function measureNode(
  node: ViewInstance | null | undefined,
): Promise<TargetRect | null> {
  if (!node) return Promise.resolve(null);
  return new Promise((resolve) =>
    node.measureInWindow((x, y, width, height) =>
      resolve(width === 0 && height === 0 ? null : { x, y, width, height }),
    ),
  );
}

/**
 * Measures every element registered under one id, relative to the overlay's own origin, so any
 * platform offset (status bar, cutout, edge-to-edge) cancels out. A visible element wins over hidden twins.
 */
async function locate(
  entries: ReadonlySet<TargetEntry> | undefined,
  origin: TargetRect,
  frame: Size,
): Promise<Hit | null> {
  if (!entries || entries.size === 0) return null;
  const list = [...entries];
  const rects = await Promise.all(list.map((e) => measureNode(e.ref.current)));
  const hits = list.flatMap((entry, i) => {
    const r = rects[i];
    if (!r) return [];
    const rect = { ...r, x: r.x - origin.x, y: r.y - origin.y };
    return [{ entry, rect, visible: isOnScreen(rect, frame) }];
  });
  return hits.find((h) => h.visible) ?? hits[0] ?? null;
}

/**
 * Mount ONCE near the app root (e.g. app/_layout.tsx), wrapping the navigator,
 * so the overlay can cover headers and tab bars.
 */
export function GuideProvider({ children }: { children: ReactNode }) {
  const { t } = useTranslation('guides');
  const targets = useRef(new Map<string, Set<TargetEntry>>());
  const scrollers = useRef(new Map<GuideId, ScrollRef>());
  const originRef = useRef<ViewInstance>(null);
  const frameRef = useRef<Size | null>(null);
  const [frame, setFrame] = useState<Size | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [view, setView] = useState<Shown | null>(null);
  const sessionRef = useRef(session);
  const viewRef = useRef(view);
  sessionRef.current = session;
  viewRef.current = view;

  const registerTarget = useCallback((targetId: string, entry: TargetEntry) => {
    const map = targets.current;
    const set = map.get(targetId) ?? new Set<TargetEntry>();
    set.add(entry);
    map.set(targetId, set);
    return () => {
      set.delete(entry);
      if (set.size === 0 && map.get(targetId) === set) map.delete(targetId);
    };
  }, []);

  const registerScroller = useCallback((id: GuideId, ref: ScrollRef) => {
    scrollers.current.set(id, ref);
    return () => {
      if (scrollers.current.get(id) === ref) scrollers.current.delete(id);
    };
  }, []);

  const onFrameLayout = useCallback((e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    frameRef.current = { width, height };
    setFrame({ width, height });
  }, []);

  const start = useCallback((id: GuideId) => {
    setSession((prev) => prev ?? { id, index: 0 });
  }, []);

  const stop = useCallback((id: GuideId) => {
    setSession((prev) => (prev?.id === id ? null : prev));
  }, []);

  const next = useCallback(() => {
    setSession((prev) => (prev ? { ...prev, index: prev.index + 1 } : prev));
  }, []);

  const finish = useCallback(() => {
    const s = sessionRef.current;
    if (s) void markGuideSeen(s.id);
    setSession(null);
  }, []);

  const touched = useCallback(
    (targetId: string) => {
      const s = sessionRef.current;
      const v = viewRef.current;
      if (!s || !v || v.index !== s.index || v.holes.length === 0) return;
      const step = stepsOf(s.id)[s.index];
      // Mark seen now: the press may navigate, and a blur only stops the guide.
      if (step?.end && step.targets[0] === targetId) finish();
    },
    [finish],
  );

  const sessionId = session?.id;
  const sessionIndex = session?.index;

  // Measure every target of the current step, retrying until each is laid out or the budget runs out.
  useEffect(() => {
    if (sessionId === undefined || sessionIndex === undefined) {
      setView(null);
      return;
    }

    const step = stepsOf(sessionId)[sessionIndex];
    if (!step) {
      setSession(null);
      return;
    }

    let cancelled = false;
    let attempts = 0;
    let scrolled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const retry = (ms: number) => {
      timer = setTimeout(() => void run(), ms);
    };

    const run = async () => {
      const size = frameRef.current ?? Dimensions.get('window');
      const origin = (await measureNode(originRef.current)) ?? {
        x: 0,
        y: 0,
        ...size,
      };
      const hits = await Promise.all(
        step.targets.map((id) => locate(targets.current.get(id), origin, size)),
      );
      if (cancelled) return;

      // Once per step: scroll the screen so a target hidden below the fold or under the tab bar shows.
      const scroller = scrollers.current.get(sessionId);
      if (!scrolled && scroller && hits.some(Boolean)) {
        scrolled = true;
        const viewport = await measureScrollViewport(scroller.current);
        const tabBar = await locate(
          targets.current.get('tab.home'),
          origin,
          size,
        );
        if (cancelled) return;
        const top = viewport ? viewport.y - origin.y : 0;
        const bottom = Math.min(
          viewport ? viewport.y - origin.y + viewport.height : size.height,
          tabBar?.visible ? tabBar.rect.y : size.height,
        );
        for (const hit of hits) {
          if (!hit || isWithinBand(hit.rect, top, bottom)) continue;
          if (
            await scrollNodeIntoView(
              scroller.current,
              hit.entry.ref.current,
              SCROLL_MARGIN,
            )
          ) {
            if (cancelled) return;
            // Keep the dim but drop stale holes and the card while the page moves under them.
            setView((v) => (v ? { ...v, holes: [], scrolling: true } : v));
            retry(SCROLL_SETTLE_MS);
            return;
          }
        }
        if (cancelled) return;
      }

      const holes = hits.flatMap((h) =>
        h?.visible
          ? [toHole(h.rect, h.entry.padding, h.entry.radius, size)]
          : [],
      );
      const settled = hits.every((h) => h !== null);
      attempts += 1;

      // The "your turn" step always shows: with its hole, or as a centered card.
      if (settled || attempts >= MEASURE_MAX_ATTEMPTS) {
        if (holes.length > 0 || step.end) {
          setView({ index: sessionIndex, holes });
        } else {
          if (__DEV__) {
            console.warn(
              `[guides] no target for "${step.key}"; skipping step.`,
            );
          }
          setSession((prev) =>
            prev ? { ...prev, index: prev.index + 1 } : prev,
          );
        }
        return;
      }
      retry(MEASURE_RETRY_MS);
    };

    void run();

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [sessionId, sessionIndex]);

  // Android back button dismisses a visible guide instead of leaving the screen.
  const isVisible = Boolean(session && view);
  useEffect(() => {
    if (!isVisible) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      finish();
      return true;
    });
    return () => sub.remove();
  }, [isVisible, finish]);

  const value = useMemo(
    () => ({ registerTarget, touched, start, stop, registerScroller }),
    [registerTarget, touched, start, stop, registerScroller],
  );

  const steps = session ? stepsOf(session.id) : null;
  const shown = session && steps && view ? steps[view.index] : undefined;

  return (
    <GuideContext.Provider value={value}>
      {children}
      {/* Reference frame: holes are measured relative to this view, which is exactly where the overlay draws. */}
      <View
        ref={originRef}
        collapsable={false}
        pointerEvents="none"
        style={StyleSheet.absoluteFill}
        onLayout={onFrameLayout}
      />
      {session && steps && view && shown && frame ? (
        <GuideOverlay
          frame={frame}
          title={t(`${shown.key}.title`)}
          body={t(`${shown.key}.body`)}
          mascot={GUIDES[session.id].mascot ?? 'onboarding'}
          index={view.index}
          total={steps.length}
          holes={view.holes}
          hideCard={Boolean(view.scrolling)}
          isEnd={shown.end}
          onNext={next}
          onFinish={finish}
        />
      ) : null}
    </GuideContext.Provider>
  );
}
