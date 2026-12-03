import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { StyledText } from '@/components/elements';
import type { LegalDoc } from './legalDocs';

interface LegalDocBodyProps {
  doc: LegalDoc;
}

export function LegalDocBody({ doc }: LegalDocBodyProps) {
  const { t } = useTranslation('legal');

  return (
    <>
      {doc.sections.map((count, i) => (
        <View
          key={i}
          className="mt-4 rounded-2xl border border-paper-300 bg-paper-50 px-4 py-4"
        >
          <View className="mb-3 flex-row items-center">
            <View
              className="mr-3 h-7 min-w-7 items-center justify-center rounded-full bg-persimmon-50 px-1"
              importantForAccessibility="no-hide-descendants"
            >
              <StyledText variant="extrabold" className="text-xs text-persimmon-700">
                {i + 1}
              </StyledText>
            </View>
            <StyledText
              variant="extrabold"
              className="flex-1 text-h3 text-ink-900"
              accessibilityRole="header"
            >
              {t(`${doc.id}S${i + 1}H`)}
            </StyledText>
          </View>
          {Array.from({ length: count }, (_, j) => (
            <StyledText
              key={j}
              variant="regular"
              className={`text-base leading-7 text-ink-700 ${j === count - 1 ? '' : 'mb-3'}`}
            >
              {t(`${doc.id}S${i + 1}P${j + 1}`)}
            </StyledText>
          ))}
        </View>
      ))}
    </>
  );
}
