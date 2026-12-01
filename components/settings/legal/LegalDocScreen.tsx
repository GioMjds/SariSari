import { useEffect } from 'react';
import { ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { StyledText } from '@/components/elements';
import { useTabBarBottomOffset } from '@/components/layout';
import { goBackToMore, MoreDetailHeader } from '@/components/more';
import { useAppInfo } from '@/hooks/useAppInfo';
import { getLegalDoc } from './legalDocs';

interface LegalDocScreenProps {
  docId: string | undefined;
}

export function LegalDocScreen({ docId }: LegalDocScreenProps) {
  const { t } = useTranslation('legal');
  const { version } = useAppInfo();
  const bottomOffset = useTabBarBottomOffset();
  const doc = getLegalDoc(docId);

  useEffect(() => {
    if (!doc) goBackToMore();
  }, [doc]);

  if (!doc) return null;

  return (
    <View className="flex-1 bg-paper-200">
      <MoreDetailHeader
        title={t(`${doc.id}Title`)}
        onBack={goBackToMore}
        backAccessibilityLabel={t('backA11y')}
      />
      <ScrollView
        contentContainerStyle={{ paddingBottom: bottomOffset + 32 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="w-full max-w-[640px] self-center px-5">
          <View className="mt-5 rounded-2xl border border-paper-300 bg-paper-50 px-4 py-4">
            <StyledText
              variant="regular"
              className="text-sm leading-6 text-ink-700"
            >
              {t('draftNote')}
            </StyledText>
            <StyledText
              variant="semibold"
              className="mt-2 text-xs leading-5 text-ink-600"
            >
              {t('updated', { version })}
            </StyledText>
          </View>

          {doc.sections.map((count, i) => (
            <View
              key={i}
              className={`mt-6 ${i === 0 ? '' : 'pt-6 border-t border-paper-300'}`}
            >
              <StyledText
                variant="extrabold"
                className="mb-1 text-xs text-persimmon-700"
                style={{ letterSpacing: 1.2 }}
                accessibilityElementsHidden
                importantForAccessibility="no"
              >
                {String(i + 1).padStart(2, '0')}
              </StyledText>
              <StyledText
                variant="extrabold"
                className="mb-3 text-h2 text-ink-900"
                accessibilityRole="header"
              >
                {t(`${doc.id}S${i + 1}H`)}
              </StyledText>
              {Array.from({ length: count }, (_, j) => (
                <StyledText
                  key={j}
                  variant="regular"
                  className="mb-3 text-base leading-7 text-ink-700"
                >
                  {t(`${doc.id}S${i + 1}P${j + 1}`)}
                </StyledText>
              ))}
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}
