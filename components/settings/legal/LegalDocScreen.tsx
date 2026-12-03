import { useEffect } from 'react';
import { ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTabBarBottomOffset } from '@/components/layout';
import { goBackToMore, MoreDetailHeader } from '@/components/more';
import { useAppInfo } from '@/hooks/useAppInfo';
import { LegalDocBody } from './LegalDocBody';
import { LegalHero } from './LegalHero';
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
          <LegalHero
            icon={doc.icon}
            note={t('draftNote')}
            updated={t('updated', { version })}
          />
          <LegalDocBody doc={doc} />
        </View>
      </ScrollView>
    </View>
  );
}
