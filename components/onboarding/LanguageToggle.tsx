import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { StyledText } from '@/components/elements';
import type { OnboardingLanguage } from '@/lib/onboardingFlow';

interface LanguageToggleProps {
  value: OnboardingLanguage;
  onChange: (next: OnboardingLanguage) => void;
}

const OPTIONS = ['tl', 'en'] as const;

/** Filipino or English for the name placeholder and the Start button only; the rest stays Filipino. */
export function LanguageToggle({ value, onChange }: LanguageToggleProps) {
  const { t } = useTranslation('onboarding');
  return (
    <View accessibilityRole="radiogroup" className="mt-4 flex-row gap-x-2">
      {OPTIONS.map((option) => {
        const selected = option === value;
        return (
          <Pressable
            key={option}
            onPress={() => onChange(option)}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            accessibilityHint={t('languageHint')}
            className={`min-h-[44px] flex-1 items-center justify-center rounded-lg border ${
              selected ? 'border-ink-900 bg-paper-50' : 'border-paper-400 bg-paper-200'
            }`}
          >
            <StyledText
              variant={selected ? 'extrabold' : 'medium'}
              className={`text-sm ${selected ? 'text-ink-900' : 'text-ink-500'}`}
            >
              {t(option === 'tl' ? 'languageTl' : 'languageEn')}
            </StyledText>
          </Pressable>
        );
      })}
    </View>
  );
}
