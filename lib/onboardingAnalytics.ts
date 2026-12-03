import AsyncStorage from '@react-native-async-storage/async-storage';
import type { StepId } from '@/lib/onboardingFlow';

/**
 * onboardingAnalytics - local event queue for the first-run onboarding.
 * Events wait in storage until a sender exists; nothing here uses the network.
 */

export type OnboardingEvent =
  | { name: 'onboarding_started' }
  | { name: 'onboarding_step_viewed'; step: StepId }
  | { name: 'onboarding_step_completed'; step: StepId; ms: number }
  | { name: 'onboarding_error'; step: StepId; field: string }
  | { name: 'onboarding_skipped'; step: StepId }
  | { name: 'onboarding_completed'; kept_sample_products: number }
  | { name: 'notif_prime_shown' }
  | { name: 'notif_prime_accepted' };

export type QueuedEvent = OnboardingEvent & { at: string };

const KEY = 'onboarding_events_v1';
// The oldest events drop first, so a long offline stretch cannot grow storage without bound.
const MAX_QUEUED = 200;

// Appends are chained, so two events fired together never overwrite each other.
let chain: Promise<void> = Promise.resolve();

export async function loadOnboardingEvents(): Promise<QueuedEvent[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as QueuedEvent[]) : [];
  } catch {
    return [];
  }
}

/** Queues one event. Never throws: losing an event must not break the flow. */
export function trackOnboarding(event: OnboardingEvent): Promise<void> {
  chain = chain.then(async () => {
    try {
      const queue = await loadOnboardingEvents();
      const next = [...queue, { ...event, at: new Date().toISOString() }];
      await AsyncStorage.setItem(KEY, JSON.stringify(next.slice(-MAX_QUEUED)));
    } catch (error) {
      console.warn('Failed to queue onboarding event', error);
    }
  });
  return chain;
}
