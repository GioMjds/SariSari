import { useEffect, useState } from 'react';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { StyledText } from '@/components/elements';
import { Modal } from '@/components/ui/Modal';
import { LegalDocBody } from './LegalDocBody';
import { LEGAL_DOCS } from './legalDocs';

interface LegalConsentDialogProps {
  visible: boolean;
  onAccept: () => void;
  onClose: () => void;
}

export function LegalConsentDialog({
  visible,
  onAccept,
  onClose,
}: LegalConsentDialogProps) {
  const { t } = useTranslation('legal');
  const { height } = useWindowDimensions();
  const [checked, setChecked] = useState(false);

  // Each opening starts unchecked, so agreeing is always a fresh choice.
  useEffect(() => {
    if (!visible) setChecked(false);
  }, [visible]);

  return (
    <Modal
      visible={visible}
      onClose={onClose}
      title={t('consentDialogTitle')}
      icon="file-text-o"
      size="lg"
      closeOnOverlay={false}
    >
      {/* Cap the height so the checkbox and button stay on screen under the long text. */}
      <ScrollView style={{ maxHeight: height * 0.45 }} persistentScrollbar>
        <StyledText variant="regular" className="text-sm leading-6 text-ink-600">
          {t('draftNote')}
        </StyledText>
        {LEGAL_DOCS.map((doc) => (
          <View key={doc.id} className="mt-6">
            <View className="flex-row items-center">
              <FontAwesome name={doc.icon} size={16} color="#C8460F" />
              <StyledText
                variant="extrabold"
                className="ml-2 flex-1 text-h2 text-ink-900"
                accessibilityRole="header"
              >
                {t(`${doc.id}Title`)}
              </StyledText>
            </View>
            <LegalDocBody doc={doc} />
          </View>
        ))}
      </ScrollView>

      <Pressable
        onPress={() => setChecked((c) => !c)}
        accessibilityRole="checkbox"
        accessibilityState={{ checked }}
        accessibilityLabel={t('consentCheck')}
        style={{ minHeight: 48 }}
        className="mt-4 flex-row items-center active:opacity-80"
      >
        <View
          className={`mr-3 h-6 w-6 items-center justify-center rounded-md border-2 ${
            checked
              ? 'border-persimmon-600 bg-persimmon-600'
              : 'border-ink-400 bg-paper-50'
          }`}
        >
          {checked ? (
            <FontAwesome name="check" size={13} color="#FAFAF7" />
          ) : null}
        </View>
        <StyledText variant="semibold" className="flex-1 text-sm leading-5 text-ink-800">
          {t('consentCheck')}
        </StyledText>
      </Pressable>

      <Pressable
        onPress={onAccept}
        disabled={!checked}
        accessibilityRole="button"
        accessibilityLabel={t('consentContinue')}
        accessibilityState={{ disabled: !checked }}
        className={`mt-3 min-h-[48px] items-center justify-center rounded-lg ${
          checked ? 'bg-persimmon-600 active:bg-persimmon-700' : 'bg-paper-400'
        }`}
      >
        <StyledText
          variant="extrabold"
          className={`text-base ${checked ? 'text-paper-50' : 'text-ink-500'}`}
        >
          {t('consentContinue')}
        </StyledText>
      </Pressable>
    </Modal>
  );
}
