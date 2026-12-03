import i18n, {
  changeAppLanguage,
  getCurrentLanguage,
  getSavedLanguage,
} from '@/lib/i18n';
import { createFlowState, type OnboardingFlowState } from '@/lib/onboardingFlow';
import { loadOnboardingProgress } from '@/lib/onboardingStorage';

/**
 * Decides where an onboarding run starts. A real run switches the app to
 * Tagalog when the owner never picked a language, then resumes saved
 * progress. A preview run (replay from Settings) reads and writes nothing.
 */
export async function startOnboarding(
  preview: boolean,
): Promise<OnboardingFlowState> {
  if (!preview) {
    if ((await getSavedLanguage()) === null) {
      try {
        await changeAppLanguage('tl');
      } catch (error) {
        console.warn('Could not switch onboarding to Tagalog', error);
      }
    }
    const saved = await loadOnboardingProgress();
    if (saved) return saved;
  }
  // Seed names follow the language the run is about to use.
  const t = i18n.getFixedT(getCurrentLanguage(), 'onboarding');
  return createFlowState({
    softdrinks: t('seeds.softdrinks'),
    bigas: t('seeds.bigas'),
  });
}
