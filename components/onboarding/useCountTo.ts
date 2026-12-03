import { useEffect, useState } from 'react';
import { useReducedMotion } from '@/hooks/useReducedMotion';

const COUNT_MS = 900;
// About 12 renders per count instead of 23; the step re-renders on each tick.
const TICK_MS = 80;

/** Counts a number from `from` to `to` once `run` is true; jumps when motion is reduced. */
export function useCountTo(from: number, to: number, run: boolean): number {
  const reduced = useReducedMotion();
  const [value, setValue] = useState(run && !reduced ? from : to);
  useEffect(() => {
    if (!run || reduced) {
      setValue(to);
      return;
    }
    const start = Date.now();
    const id = setInterval(() => {
      const t = Math.min(1, (Date.now() - start) / COUNT_MS);
      setValue(Math.round(from + (to - from) * t));
      if (t >= 1) clearInterval(id);
    }, TICK_MS);
    return () => clearInterval(id);
  }, [from, to, run, reduced]);
  return value;
}
