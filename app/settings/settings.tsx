import { useTabBarBottomOffset } from '@/components/layout';
import { goBackToMore, MoreDetailHeader } from '@/components/more';
import { CreditPolicyCard } from '@/components/settings/CreditPolicyCard';
import { LanguagePickerDialog } from '@/components/settings/LanguagePickerDialog';
import { LEGAL_DOCS } from '@/components/settings/legal';
import { NearExpiryDaysCard } from '@/components/settings/NearExpiryDaysCard';
import { NotificationsCard } from '@/components/settings/NotificationsCard';
import { OwnerPinSettingsCard } from '@/components/settings/OwnerPinSettingsCard';
import { PinPolicyCard } from '@/components/settings/PinPolicyCard';
import {
  SettingsRow,
  SettingsSection,
} from '@/components/settings/SettingsPrimitives';
import { VoidWindowCard } from '@/components/settings/VoidWindowCard';
import { useProfile } from '@/hooks/useProfile';
import { SupportedLanguage } from '@/lib/i18n';
import { withProf } from '@/utils/perf';
import { type Href, router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

function Settings() {
  const { t, i18n } = useTranslation();
  const { profile, loading: profileLoading } = useProfile();
  const [languagePickerOpen, setLanguagePickerOpen] = useState<boolean>(false);
  const bottomOffset = useTabBarBottomOffset();

  const activeLang = i18n.language as SupportedLanguage;
  const languageValue =
    activeLang === 'tl'
      ? t('common:languageTagalog')
      : t('common:languageEnglish');

  return (
    <View className="flex-1 bg-paper-200">
      <MoreDetailHeader
        title={t('common:settingsTitle')}
        onBack={goBackToMore}
        backAccessibilityLabel={t('common:moreBackA11y')}
      />

      <KeyboardAwareScrollView
        bottomOffset={64}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: bottomOffset + 24 }}
        showsVerticalScrollIndicator={false}
      >
        <SettingsSection title={t('common:settingsStoreSection')}>
          <SettingsRow
            label={t('common:settingsStoreName')}
            value={
              profileLoading
                ? t('common:loading')
                : profile?.storeName?.trim() || '—'
            }
            icon="home"
          />
          <SettingsRow
            label={t('common:settingsOwnerName')}
            value={
              profileLoading ? t('common:loading') : (profile?.ownerName ?? '—')
            }
            icon="user"
          />
          <SettingsRow
            label={t('common:settingsLanguage')}
            value={languageValue}
            icon="globe"
            interactive
            onPress={() => setLanguagePickerOpen(true)}
          />
        </SettingsSection>

        <SettingsSection
          title={t('settings:notifications.section')}
          subtitle={t('settings:notifications.intro')}
        >
          <NotificationsCard />
        </SettingsSection>

        <SettingsSection title={t('common:settingsSecuritySection')}>
          <OwnerPinSettingsCard />
        </SettingsSection>

        <SettingsSection
          title={t('settings:pin_policy.section')}
          subtitle={t('settings:pin_policy.intro')}
        >
          <PinPolicyCard />
        </SettingsSection>

        <SettingsSection title={t('common:settingsSalesSection')}>
          <VoidWindowCard />
        </SettingsSection>

        <SettingsSection title={t('settings:credit_policy.section')}>
          <CreditPolicyCard />
        </SettingsSection>

        <SettingsSection title={t('settings:near_expiry.section')}>
          <NearExpiryDaysCard />
        </SettingsSection>

        {__DEV__ ? (
          <SettingsSection title={t('common:settingsDevSection')}>
            <SettingsRow
              label={t('common:settingsPreviewOnboarding')}
              value={t('common:settingsPreviewOnboardingValue')}
              icon="play-circle"
              interactive
              onPress={() => router.push('/onboarding?preview=1' as Href)}
            />
          </SettingsSection>
        ) : null}

        <SettingsSection
          title={t('settings:legal.section')}
          subtitle={t('settings:legal.intro')}
        >
          {LEGAL_DOCS.map((doc) => (
            <SettingsRow
              key={doc.id}
              label={t(`legal:${doc.id}Title`)}
              value={t(`settings:legal.sub.${doc.id}`)}
              icon={doc.icon}
              accessibilityHint={t('settings:legal.hint')}
              interactive
              onPress={() => router.push(`/settings/legal/${doc.id}` as Href)}
            />
          ))}
        </SettingsSection>
      </KeyboardAwareScrollView>

      <LanguagePickerDialog
        visible={languagePickerOpen}
        onClose={() => setLanguagePickerOpen(false)}
      />
    </View>
  );
}

export default withProf(Settings, 'settings/settings');
