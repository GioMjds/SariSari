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
import { BackHandler } from 'react-native';
import { useTranslation } from 'react-i18next';
import { GuideOverlay } from './GuideOverlay';
import { GUIDES, type GuideId } from './registry';
import { markGuideSeen } from './storage';
import type { GuideStep, TargetRect, TargetRef } from './types';

const MEASURE_RETRY_MS = 50;
const MEASURE_MAX_ATTEMPTS = 20; // ~1s total before a step is skipped

type Session = { id: GuideId; index: number };

type GuideContextValue = {
  /** Returns an unregister function. Used by <GuideTarget>. */
  registerTarget: (targetId: string, ref: TargetRef) => () => void;
  /** Starts a guide. Ignored if one is already running. */
  start: (id: GuideId) => void;
  /** Closes the guide without marking it as seen (e.g. the screen unmounted). */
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

/**
 * Mount ONCE near the app root (e.g. app/_layout.tsx), wrapping the navigator,
 * so the overlay can cover headers and tab bars.
 */
export function GuideProvider({ children }: { children: ReactNode }) {
  const { t } = useTranslation('guides');
  const targets = useRef(new Map<string, TargetRef>());
  const [session, setSession] = useState<Session | null>(null);
  const [rect, setRect] = useState<TargetRect | null>(null);
  // True once any step of the running session was drawn.
  const shownRef = useRef(false);

  const registerTarget = useCallback((targetId: string, ref: TargetRef) => {
    targets.current.set(targetId, ref);
    return () => {
      if (targets.current.get(targetId) === ref)
        targets.current.delete(targetId);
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

  const skip = useCallback(() => {
    setSession((prev) => {
      if (prev) void markGuideSeen(prev.id);
      return null;
    });
  }, []);

  const sessionId = session?.id;
  const sessionIndex = session?.index;

  // Measure the current step's target (with retries until it has laid out).
  useEffect(() => {
    if (sessionId === undefined || sessionIndex === undefined) {
      shownRef.current = false;
      setRect(null);
      return;
    }

    const steps: readonly GuideStep[] = GUIDES[sessionId].steps;
    const step = steps[sessionIndex];

    // Ran past the last step: complete only if the user actually saw a step, so an empty
    // screen (no targets yet) retries on the next focus instead of burning the guide.
    if (!step) {
      if (shownRef.current) void markGuideSeen(sessionId);
      setSession(null);
      return;
    }

    // Drop the previous step's rect so a missing target never shows stale text over an old spotlight.
    setRect(null);

    let cancelled = false;
    let attempts = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const retryOrSkip = () => {
      if (cancelled) return;
      attempts += 1;
      if (attempts > MEASURE_MAX_ATTEMPTS) {
        if (__DEV__) {
          console.warn(
            `[guides] target "${step.targetId}" never appeared; skipping step.`,
          );
        }
        setSession((prev) =>
          prev ? { ...prev, index: prev.index + 1 } : prev,
        );
        return;
      }
      timer = setTimeout(tryMeasure, MEASURE_RETRY_MS);
    };

    const tryMeasure = () => {
      const node = targets.current.get(step.targetId)?.current;
      if (!node) {
        retryOrSkip();
        return;
      }
      node.measureInWindow((x, y, width, height) => {
        if (cancelled) return;
        if (width === 0 && height === 0) {
          retryOrSkip();
          return;
        }
        shownRef.current = true;
        setRect({ x, y, width, height });
      });
    };

    tryMeasure();

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [sessionId, sessionIndex]);

  // Android back button dismisses a visible guide instead of leaving the screen.
  const isVisible = Boolean(session && rect);
  useEffect(() => {
    if (!isVisible) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      skip();
      return true;
    });
    return () => sub.remove();
  }, [isVisible, skip]);

  const value = useMemo(
    () => ({ registerTarget, start, stop }),
    [registerTarget, start, stop],
  );

  const activeSteps: readonly GuideStep[] | null = session
    ? GUIDES[session.id].steps
    : null;
  const activeStep =
    session && activeSteps ? activeSteps[session.index] : undefined;

  return (
    <GuideContext.Provider value={value}>
      {children}
      {session && activeSteps && activeStep && rect ? (
        <GuideOverlay
          title={t(`${activeStep.targetId}.title`)}
          body={t(`${activeStep.targetId}.body`)}
          mascot={GUIDES[session.id].mascot ?? 'onboarding'}
          index={session.index}
          total={activeSteps.length}
          rect={rect}
          onNext={next}
          onSkip={skip}
        />
      ) : null}
    </GuideContext.Provider>
  );
}
