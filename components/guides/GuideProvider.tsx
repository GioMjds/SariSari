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
const MEASURE_MAX_ATTEMPTS = 20;
const SCROLL_SETTLE_MS = 350;
const SCROLL_MARGIN = 24;

const TAB_BAR_TARGET_ID = 'tab.home';

type Session = { id: GuideId; index: number };
type Shown = { index: number; holes: Hole[]; scrolling?: boolean };
type Size = { width: number; height: number };
type Hit = { entry: TargetEntry; rect: TargetRect; visible: boolean };

type GuideContextValue = {
  registerTarget: (targetId: string, entry: TargetEntry) => () => void;
  touched: (targetId: string) => void;
  start: (id: GuideId) => void;
  stop: (id: GuideId) => void;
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

export function useOptionalGuide(): GuideContextValue | null {
  return useContext(GuideContext);
}

function createTask() {
  let cancelled = false;
  const timers = new Map<ReturnType<typeof setTimeout>, () => void>();

  return {
    get cancelled() {
      return cancelled;
    },
    sleep(ms: number): Promise<void> {
      return new Promise<void>((resolve) => {
        const id = setTimeout(() => {
          timers.delete(id);
          resolve();
        }, ms);
        timers.set(id, resolve);
      });
    },
    dispose() {
      if (cancelled) return;
      cancelled = true;
      for (const [id, resolve] of timers) {
        clearTimeout(id);
        resolve();
      }
      timers.clear();
    },
  };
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

function measureStepHits(
  targetIds: readonly string[],
  targets: ReadonlyMap<string, Set<TargetEntry>>,
  origin: TargetRect,
  frame: Size,
): Promise<(Hit | null)[]> {
  return Promise.all(
    targetIds.map((id) => locate(targets.get(id), origin, frame)),
  );
}

/** Scrolls the first off-band hit into view. Returns `true` if a scroll occurred. */
async function scrollIntoBand(
  scroller: ScrollRef,
  hits: readonly (Hit | null)[],
  top: number,
  bottom: number,
): Promise<boolean> {
  for (const hit of hits) {
    if (!hit || isWithinBand(hit.rect, top, bottom)) continue;
    const didScroll = await scrollNodeIntoView(
      scroller.current,
      hit.entry.ref.current,
      SCROLL_MARGIN,
    );
    if (didScroll) return true;
  }
  return false;
}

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
  useEffect(() => {
    sessionRef.current = session;
    viewRef.current = view;
  }, [session, view]);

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
    const prev = frameRef.current;
    if (prev && prev.width === width && prev.height === height) return;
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
    const current = sessionRef.current;
    if (current) void markGuideSeen(current.id);
    setSession(null);
  }, []);

  const touched = useCallback(
    (targetId: string) => {
      const current = sessionRef.current;
      const shown = viewRef.current;

      if (
        !current ||
        !shown ||
        shown.index !== current.index ||
        shown.holes.length === 0
      ) {
        return;
      }

      const step = stepsOf(current.id)[current.index];
      if (step?.end && step.targets[0] === targetId) finish();
    },
    [finish],
  );

  const sessionId = session?.id;
  const sessionIndex = session?.index;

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

    const task = createTask();

    const commitStep = (holes: Hole[], isEnd: boolean | undefined) => {
      if (holes.length > 0 || isEnd) {
        setView({ index: sessionIndex, holes });
        return;
      }
      if (__DEV__) {
        console.warn(`[guides] no target for "${step.key}"; skipping step.`);
      }
      setSession((prev) => (prev ? { ...prev, index: prev.index + 1 } : prev));
    };

    const resolveStep = async (): Promise<void> => {
      let scrolled = false;
      let attempts = 0;

      while (!task.cancelled) {
        const size = frameRef.current ?? Dimensions.get('window');
        const origin = (await measureNode(originRef.current)) ?? {
          x: 0,
          y: 0,
          ...size,
        };
        if (task.cancelled) return;

        const hits = await measureStepHits(
          step.targets,
          targets.current,
          origin,
          size,
        );
        if (task.cancelled) return;

        if (!scrolled) {
          const scroller = scrollers.current.get(sessionId);
          if (scroller && hits.some(Boolean)) {
            scrolled = true;

            const viewport = await measureScrollViewport(scroller.current);
            const tabBar = await locate(
              targets.current.get(TAB_BAR_TARGET_ID),
              origin,
              size,
            );
            if (task.cancelled) return;

            const top = viewport ? viewport.y - origin.y : 0;
            const bottom = Math.min(
              viewport ? viewport.y - origin.y + viewport.height : size.height,
              tabBar?.visible ? tabBar.rect.y : size.height,
            );

            if (await scrollIntoBand(scroller, hits, top, bottom)) {
              if (task.cancelled) return;
              setView((v) => (v ? { ...v, holes: [], scrolling: true } : v));
              await task.sleep(SCROLL_SETTLE_MS);
              continue;
            }
            if (task.cancelled) return;
          }
        }

        const holes = hits.flatMap((hit) =>
          hit?.visible
            ? [toHole(hit.rect, hit.entry.padding, hit.entry.radius, size)]
            : [],
        );
        const settled = hits.every((hit) => hit !== null);
        attempts += 1;

        if (settled || attempts >= MEASURE_MAX_ATTEMPTS) {
          commitStep(holes, step.end);
          return;
        }

        await task.sleep(MEASURE_RETRY_MS);
      }
    };

    void resolveStep();
    return () => task.dispose();
  }, [sessionId, sessionIndex]);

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
  const shown = steps && view ? steps[view.index] : undefined;

  const overlay =
    session && steps && view && shown && frame ? (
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
    ) : null;

  return (
    <GuideContext.Provider value={value}>
      {children}
      <View
        ref={originRef}
        collapsable={false}
        pointerEvents="none"
        style={StyleSheet.absoluteFill}
        onLayout={onFrameLayout}
      />
      {overlay}
    </GuideContext.Provider>
  );
}
