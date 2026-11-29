import { useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import { clearActiveGuide, setActiveGuide } from './activeGuide';
import { useGuide } from './GuideProvider';
import type { GuideId } from './registry';
import type { ScrollRef } from './scroll';
import { hasSeenGuide } from './storage';

const AUTO_START_DELAY_MS = 400;

type Options = {
  autoStart?: boolean;
  scrollRef?: ScrollRef;
};

/**
 * Call once per screen:
 *   useScreenGuide('pos');
 * Focus-based, not mount-based: sub-tabs stay mounted while off-screen, so only the
 * focused screen registers its guide (the header "?" replays it) and auto-starts it.
 */
export function useScreenGuide(
  guideId: GuideId,
  { autoStart = true, scrollRef }: Options = {},
) {
  const { start, stop, registerScroller } = useGuide();

  // Scroller registration is scoped to the focus session, but lives in its own
  // effect so a changing `scrollRef` (e.g. swapping lists) doesn't restart the
  // auto-start lifecycle below.
  useFocusEffect(
    useCallback(() => {
      if (!scrollRef) return;
      return registerScroller(guideId, scrollRef);
    }, [guideId, scrollRef, registerScroller]),
  );

  // Active-guide lifecycle: publish which guide is on-screen, auto-start on
  // first visit, and stop without marking-seen when the screen loses focus.
  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      let timer: ReturnType<typeof setTimeout> | undefined;

      const clearTimer = () => {
        if (timer === undefined) return;
        clearTimeout(timer);
        timer = undefined;
      };

      setActiveGuide(guideId);

      if (autoStart) {
        void hasSeenGuide(guideId)
          .then((seen) => {
            if (cancelled || seen) return;
            timer = setTimeout(() => {
              timer = undefined; // prevent a redundant clear on teardown
              if (!cancelled) start(guideId);
            }, AUTO_START_DELAY_MS);
          })
          .catch((error) => {
            // A storage failure shouldn't take the screen down; just skip auto-start.
            if (__DEV__) {
              console.warn(
                `[guides] failed to read seen state for "${guideId}":`,
                error,
              );
            }
          });
      }

      return () => {
        cancelled = true;
        clearTimer();
        clearActiveGuide(guideId);
        // Leaving the screen mid-guide closes it WITHOUT marking it seen.
        stop(guideId);
      };
    }, [guideId, autoStart, start, stop]),
  );
}
