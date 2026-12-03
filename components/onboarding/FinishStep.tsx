import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { StyledText } from '@/components/elements';
import type { OnboardingFlowState } from '@/lib/onboardingFlow';
import { practiceProducts, practiceProgress } from '@/lib/onboardingSandbox';
import { ONBOARDING_COLORS } from './palette';

interface FinishStepProps {
  state: OnboardingFlowState;
  setKeepProducts: (keep: boolean) => void;
}

const CHECKS = [
  ['product', 'checkProduct'],
  ['sale', 'checkSale'],
  ['utang', 'checkUtang'],
  ['payment', 'checkPayment'],
] as const;

/** The four core actions the owner practiced, with a sage progress bar. */
function Checklist({ state }: { state: OnboardingFlowState }) {
  const { t } = useTranslation('onboarding');
  const progress = practiceProgress(state.sandbox);
  const done = CHECKS.filter(([key]) => progress[key]).length;
  return (
    <View
      accessible
      accessibilityLabel={`${t('gettingStartedProgress', { done, total: CHECKS.length })}. ${CHECKS.filter(([key]) => progress[key]).map(([, label]) => t(label)).join(', ')}`}
      className="gap-y-3 rounded-card border border-dashed border-paper-400 bg-paper-50 p-4"
    >
      <View
        accessibilityRole="progressbar"
        accessibilityValue={{ min: 0, max: CHECKS.length, now: done }}
        className="h-2 overflow-hidden rounded-full bg-paper-300"
      >
        <View
          className="h-2 rounded-full bg-sage-500"
          style={{ width: `${(done / CHECKS.length) * 100}%` }}
        />
      </View>
      {CHECKS.map(([key, label]) => (
        <View key={key} className="flex-row items-center gap-x-3">
          <Ionicons
            name={progress[key] ? 'checkmark-circle' : 'ellipse-outline'}
            size={22}
            color={
              progress[key] ? ONBOARDING_COLORS.success : ONBOARDING_COLORS.muted
            }
          />
          <StyledText
            variant="semibold"
            className={`text-base ${progress[key] ? 'text-ink-900' : 'text-ink-500'}`}
          >
            {t(label)}
          </StyledText>
        </View>
      ))}
    </View>
  );
}

interface ChoiceProps {
  label: string;
  hint?: string;
  selected: boolean;
  onPress: () => void;
}

function Choice({ label, hint, selected, onPress }: ChoiceProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={label}
      {...(hint ? { accessibilityHint: hint } : {})}
      className={`min-h-[56px] flex-row items-center gap-x-3 rounded-card border p-4 ${
        selected
          ? 'border-persimmon-600 bg-paper-50'
          : 'border-dashed border-paper-400 bg-paper-50'
      }`}
    >
      <Ionicons
        name={selected ? 'radio-button-on' : 'radio-button-off'}
        size={22}
        color={selected ? ONBOARDING_COLORS.action : ONBOARDING_COLORS.muted}
      />
      <View className="flex-1">
        <StyledText variant="extrabold" className="text-base text-ink-900">
          {label}
        </StyledText>
        {hint ? (
          <StyledText variant="regular" className="mt-0.5 text-xs text-ink-500">
            {hint}
          </StyledText>
        ) : null}
      </View>
    </Pressable>
  );
}

/**
 * Screen 7 work area: the summary checklist, then the choice between starting
 * clean (default) and keeping the owner's practice products.
 */
export function FinishStep({ state, setKeepProducts }: FinishStepProps) {
  const { t } = useTranslation('onboarding');
  if (state.subStep === 'summary') return <Checklist state={state} />;
  if (state.subStep !== 'choice') return null;
  const names = practiceProducts(state.sandbox)
    .map((p) => p.name)
    .join(', ');
  return (
    <View accessibilityRole="radiogroup" className="gap-y-3">
      <Choice
        label={t('choiceClear')}
        selected={!state.keepProducts}
        onPress={() => setKeepProducts(false)}
      />
      <Choice
        label={`${t('choiceKeep')}: ${names}`}
        hint={t('choiceKeepHint')}
        selected={state.keepProducts}
        onPress={() => setKeepProducts(true)}
      />
    </View>
  );
}
