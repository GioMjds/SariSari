import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { StyledText } from '@/components/elements';
import { changeAppLanguage, type SupportedLanguage } from '@/lib/i18n';

type SupportedLanguageOption = {
  lang: SupportedLanguage;
  labelKey: string;
}

const OPTIONS = [
  { lang: 'en', labelKey: 'common:languageEnglish' },
  { lang: 'tl', labelKey: 'common:languageTagalog' },
] satisfies readonly SupportedLanguageOption[];

export function LanguageToggle() {
  const { t, i18n } = useTranslation();
  const active = i18n.language as SupportedLanguage;

  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={t('onboarding:langPickerPrompt')}
      className="flex-row gap-1"
    >
      {OPTIONS.map(({ lang, labelKey }) => {
        const selected = lang === active;
        return (
          <Pressable
            key={lang}
            onPress={() => {
              if (!selected) void changeAppLanguage(lang);
            }}
            accessibilityRole="radio"
            accessibilityState={{ selected, checked: selected }}
            className={`min-h-[48px] min-w-[64px] items-center justify-center rounded-md border px-3 ${
              selected
                ? 'bg-cinnamon-500 border-cinnamon-500'
                : 'bg-paper-50 border-paper-400 active:bg-paper-100'
            }`}
          >
            <StyledText
              variant={selected ? 'extrabold' : 'medium'}
              className={`text-sm ${selected ? 'text-paper-50' : 'text-ink-900'}`}
            >
              {t(labelKey)}
            </StyledText>
          </Pressable>
        );
      })}
    </View>
  );
}
