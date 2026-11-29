import { useSyncExternalStore } from 'react';
import type { GuideId } from './registry';

// Tiny external store so only the header help button re-renders when the focused guide changes.
let activeId: GuideId | null = null;
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const emit = () => listeners.forEach((l) => l());

export function setActiveGuide(id: GuideId) {
  if (activeId === id) return;
  activeId = id;
  emit();
}

/** Clears only if `id` is still active, so a newly focused screen is never wiped by the old one's blur. */
export function clearActiveGuide(id: GuideId) {
  if (activeId !== id) return;
  activeId = null;
  emit();
}

export const useActiveGuideId = (): GuideId | null =>
  useSyncExternalStore(subscribe, () => activeId);
