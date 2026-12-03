import { useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { SariWordmark } from '@/components/brand/SariWordmark';
import { StyledText } from '@/components/elements';
import { LegalConsentDialog } from '@/components/settings/legal';
import { LEGAL_VERSION } from '@/constants';
import { saveLegalConsent } from '@/lib';
import { withProf } from '@/utils/perf';

function LegalUpdate() {
  const { t } = useTranslation('legal');
  const insets = useSafeAreaInsets();
  const router = useRouter();
  // Opens on arrival; closing it leaves this screen so the owner can reopen it.
  const [open, setOpen] = useState(true);
  const saving = useRef(false);

  const onAccept = async () => {
    if (saving.current) return;
    saving.current = true;
    try {
      await saveLegalConsent(LEGAL_VERSION);
      setOpen(false);
      router.replace('/home' as Href);
    } catch {
      // Storage failed; the owner can tap Continue again.
      saving.current = false;
    }
  };

  return (
    <View
      className="flex-1 justify-center bg-paper-200"
      style={{ paddingTop: insets.top, paddingBottom: insets.bottom + 12 }}
    >
      <View className="w-full max-w-[640px] self-center px-5">
        <SariWordmark height={36} decorative />
        <StyledText
          variant="extrabold"
          className="mt-6 text-h2 text-ink-900"
          accessibilityRole="header"
        >
          {t('consentUpdateTitle')}
        </StyledText>
        <StyledText
          variant="regular"
          className="mb-6 mt-2 text-base leading-7 text-ink-700"
        >
          {t('consentUpdateBody')}
        </StyledText>
        <Pressable
          onPress={() => setOpen(true)}
          accessibilityRole="button"
          accessibilityLabel={t('consentDialogTitle')}
          className="min-h-[54px] items-center justify-center rounded-lg bg-persimmon-600 active:bg-persimmon-700"
        >
          <StyledText variant="extrabold" className="text-base text-paper-50">
            {t('consentDialogTitle')}
          </StyledText>
        </Pressable>
      </View>
      <LegalConsentDialog
        visible={open}
        onAccept={onAccept}
        onClose={() => setOpen(false)}
      />
    </View>
  );
}

export default withProf(LegalUpdate, 'legal-update');
