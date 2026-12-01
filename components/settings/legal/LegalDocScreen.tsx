import { useEffect } from 'react';
import { ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { StyledText } from '@/components/elements';
import { useTabBarBottomOffset } from '@/components/layout';
import { goBackToMore, MoreDetailHeader } from '@/components/more';
import { useAppInfo } from '@/hooks/useAppInfo';
import { getLegalDoc, OPEN_SOURCE_PACKAGES } from './legalDocs';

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
        contentContainerStyle={{ paddingBottom: bottomOffset + 24 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="px-5 pt-4">
          <StyledText variant="regular" className="text-xs text-ink-500">
            {t('draftNote')}
          </StyledText>
          <StyledText variant="regular" className="text-xs text-ink-500 mt-1">
            {t('updated', { version })}
          </StyledText>
        </View>

        {doc.sections.map((count, i) => (
          <View key={i} className="px-5 mt-6">
            <StyledText
              variant="extrabold"
              className="text-h3 text-ink-900 mb-2"
              accessibilityRole="header"
            >
              {t(`${doc.id}S${i + 1}H`)}
            </StyledText>
            {Array.from({ length: count }, (_, j) => (
              <StyledText
                key={j}
                variant="regular"
                className="text-sm text-ink-700 leading-6 mb-2"
              >
                {t(`${doc.id}S${i + 1}P${j + 1}`)}
              </StyledText>
            ))}
          </View>
        ))}

        {doc.id === 'licenses' ? (
          <View className="px-5 mt-4">
            {OPEN_SOURCE_PACKAGES.map((name) => (
              <StyledText
                key={name}
                variant="regular"
                className="text-sm text-ink-600 py-1"
              >
                {name}
              </StyledText>
            ))}
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}
