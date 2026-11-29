import { useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import { clearActiveGuide, setActiveGuide } from './activeGuide';
import { useGuide } from './GuideProvider';
import type { GuideId } from './registry';
import type { ScrollRef } from './scroll';
import { hasSeenGuide } from './storage';

/** Gives the screen's transition and first layout time to settle before spotlighting. */
const AUTO_START_DELAY_MS = 400;

type Options = {
  /** Start automatically on first visit. Default: true. */
  autoStart?: boolean;
  /** The screen's ScrollView or FlatList ref, so a step can scroll a hidden target into view. */
  scrollRef?: ScrollRef;
};

/**
 * Call once per screen:
 *   useScreenGuide('pos');
 * Focus-based, not mount-based: sub-tabs stay mounted while off-screen, so only the focused
 * screen registers its guide (the header "?" replays it) and auto-starts it.
 */
export function useScreenGuide(
  guideId: GuideId,
  { autoStart = true, scrollRef }: Options = {},
) {
  const { start, stop, registerScroller } = useGuide();

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      let timer: ReturnType<typeof setTimeout> | undefined;

      setActiveGuide(guideId);
      const unregisterScroller = scrollRef
        ? registerScroller(guideId, scrollRef)
        : undefined;

      if (autoStart) {
        void hasSeenGuide(guideId).then((seen) => {
          if (cancelled || seen) return;
          timer = setTimeout(() => {
            if (!cancelled) start(guideId);
          }, AUTO_START_DELAY_MS);
        });
      }

      return () => {
        cancelled = true;
        if (timer) clearTimeout(timer);
        clearActiveGuide(guideId);
        unregisterScroller?.();
        // Leaving the screen mid-guide closes it WITHOUT marking it seen.
        stop(guideId);
      };
    }, [guideId, autoStart, scrollRef, start, stop, registerScroller]),
  );
}
