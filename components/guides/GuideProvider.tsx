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
import { BackHandler, Dimensions } from 'react-native';
import { useTranslation } from 'react-i18next';
import { GuideOverlay } from './GuideOverlay';
import { isOnScreen, toHole } from './layout';
import { GUIDES, stepsOf, type GuideId } from './registry';
import { markGuideSeen } from './storage';
import type { Hole, TargetEntry } from './types';

const MEASURE_RETRY_MS = 50;
const MEASURE_MAX_ATTEMPTS = 20; // ~1s before missing targets are given up on

type Session = { id: GuideId; index: number };
/** What the overlay currently draws; kept while the next step measures so the dim never flickers. */
type Shown = { index: number; holes: Hole[] };
/** A hole, "off" (measured but off-screen, so dropped), or null (not laid out yet, retry). */
type Measured = Hole | 'off' | null;

type GuideContextValue = {
  /** Returns an unregister function. Used by <GuideTarget>. */
  registerTarget: (targetId: string, entry: TargetEntry) => () => void;
  /** Called by <GuideTarget> on touch end; ends the guide when the lit first-action target is tapped. */
  touched: (targetId: string) => void;
  /** Starts a guide. Ignored if one is already running. */
  start: (id: GuideId) => void;
  /** Closes the guide without marking it as seen (e.g. the screen lost focus). */
  stop: (id: GuideId) => void;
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

function measure(entry: TargetEntry | undefined): Promise<Measured> {
  const node = entry?.ref.current;
  if (!entry || !node) return Promise.resolve(null);
  return new Promise((resolve) => {
    node.measureInWindow((x, y, width, height) => {
      if (width === 0 && height === 0) return resolve(null);
      const screen = Dimensions.get('window');
      const rect = { x, y, width, height };
      resolve(
        isOnScreen(rect, screen)
          ? toHole(rect, entry.padding, entry.radius, screen)
          : 'off',
      );
    });
  });
}

/** Several mounted elements may share an id (off-screen tabs, empty-state twins); the visible one wins. */
async function measureAny(
  entries: ReadonlySet<TargetEntry> | undefined,
): Promise<Measured> {
  if (!entries || entries.size === 0) return null;
  const results = await Promise.all([...entries].map(measure));
  const hole = results.find((r): r is Hole => r !== null && r !== 'off');
  if (hole) return hole;
  return results.every((r) => r === 'off') ? 'off' : null;
}

/**
 * Mount ONCE near the app root (e.g. app/_layout.tsx), wrapping the navigator,
 * so the overlay can cover headers and tab bars.
 */
export function GuideProvider({ children }: { children: ReactNode }) {
  const { t } = useTranslation('guides');
  const targets = useRef(new Map<string, Set<TargetEntry>>());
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
    let timer: ReturnType<typeof setTimeout> | undefined;

    const run = async () => {
      const results = await Promise.all(
        step.targets.map((id) => measureAny(targets.current.get(id))),
      );
      if (cancelled) return;
      const holes = results.filter((r): r is Hole => r !== null && r !== 'off');
      const settled = results.every((r) => r !== null);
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
      timer = setTimeout(run, MEASURE_RETRY_MS);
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
    () => ({ registerTarget, touched, start, stop }),
    [registerTarget, touched, start, stop],
  );

  const steps = session ? stepsOf(session.id) : null;
  const shown = session && steps && view ? steps[view.index] : undefined;

  return (
    <GuideContext.Provider value={value}>
      {children}
      {session && steps && view && shown ? (
        <GuideOverlay
          title={t(`${shown.key}.title`)}
          body={t(`${shown.key}.body`)}
          mascot={GUIDES[session.id].mascot ?? 'onboarding'}
          index={view.index}
          total={steps.length}
          holes={view.holes}
          isEnd={shown.end}
          onNext={next}
          onFinish={finish}
        />
      ) : null}
    </GuideContext.Provider>
  );
}
