import AsyncStorage from '@react-native-async-storage/async-storage';
import { loadOnboardingEvents, trackOnboarding } from '@/lib/onboardingAnalytics';

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe('onboarding analytics queue', () => {
  it('queues events in order with a timestamp', async () => {
    await trackOnboarding({ name: 'onboarding_started' });
    await trackOnboarding({ name: 'onboarding_step_completed', step: 'product', ms: 1200 });
    const events = await loadOnboardingEvents();
    expect(events.map((e) => e.name)).toEqual(['onboarding_started', 'onboarding_step_completed']);
    expect(events[1]).toMatchObject({ step: 'product', ms: 1200, at: expect.any(String) });
  });

  it('keeps every event when two are fired together', async () => {
    await Promise.all([
      trackOnboarding({ name: 'notif_prime_shown' }),
      trackOnboarding({ name: 'notif_prime_accepted' }),
    ]);
    expect(await loadOnboardingEvents()).toHaveLength(2);
  });

  it('drops the oldest events past the cap', async () => {
    for (let i = 0; i < 205; i++) {
      await trackOnboarding({ name: 'onboarding_error', step: 'sale', field: String(i) });
    }
    const events = await loadOnboardingEvents();
    expect(events).toHaveLength(200);
    expect(events[0]).toMatchObject({ field: '5' });
  });

  it('survives damaged storage', async () => {
    await AsyncStorage.setItem('onboarding_events_v1', '{oops');
    expect(await loadOnboardingEvents()).toEqual([]);
    await trackOnboarding({ name: 'onboarding_started' });
    expect(await loadOnboardingEvents()).toHaveLength(1);
  });
});
