import { withProf } from '@/utils/perf';
import { OnboardingShell, useOnboarding } from '@/components/onboarding';

function OnboardingPage() {
  const onboarding = useOnboarding();
  return <OnboardingShell {...onboarding} />;
}

export default withProf(OnboardingPage, 'onboarding/index');
