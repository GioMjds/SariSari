import { StyledText } from '@/components/elements';
import { MoreDetailHeader } from '@/components/more';
import {
  EServiceSubmitBar,
  ESERVICE_ERROR_HEIGHT,
  ESERVICE_SUBMIT_BAR_HEIGHT,
} from '@/components/services/EServiceSubmitBar';
import { ProviderGrid } from '@/components/services/ProviderGrid';
import {
  BANK_OPTIONS,
  LOAD_OPTIONS,
  useNewWalletForm,
  WALLET_OTHER,
  type WalletField,
} from '@/components/services/useNewWalletForm';
import { useScrollToField } from '@/components/services/useScrollToField';
import { KEYBOARD_TOOLBAR_THEME } from '@/lib/theme';
import { withProf } from '@/utils/perf';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, TextInput, View } from 'react-native';
import {
  KeyboardAwareScrollView,
  KeyboardStickyView,
  KeyboardToolbar,
} from 'react-native-keyboard-controller';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

const IS_IOS = Platform.OS === 'ios';
const CONTENT = 'w-full max-w-[560px] self-center';

function SectionTitle({ children }: { children: string }) {
  return (
    <StyledText
      variant="extrabold"
      accessibilityRole="header"
      className="text-base text-ink-900 mt-5 mb-2"
    >
      {children}
    </StyledText>
  );
}

function NewWalletScreen() {
  const { t } = useTranslation('eServices');
  const { t: tc } = useTranslation('common');
  const insets = useSafeAreaInsets();
  const form = useNewWalletForm();
  const { scrollRef, onField, scrollTo } = useScrollToField<WalletField>(0);
  const nameRef = useRef<TextInput>(null);

  // Bring the failed section into view, and open the keyboard on the name.
  useEffect(() => {
    if (!form.errorField) return;
    scrollTo(form.errorField);
    if (form.errorField === 'name') nameRef.current?.focus();
  }, [form.errorTick, form.errorField, scrollTo]);
  const otherOptions = [{ id: WALLET_OTHER, label: t('walletOther') }];

  return (
    <SafeAreaView className="flex-1 bg-paper-200" edges={['top']}>
      <MoreDetailHeader
        title={t('walletNewTitle')}
        subtitle={t('walletNewSubtitle')}
        onBack={form.goBack}
        backAccessibilityLabel={t('backLabel')}
      />

      <KeyboardAwareScrollView
        ref={scrollRef}
        className="flex-1"
        showsVerticalScrollIndicator={false}
        bottomOffset={ESERVICE_SUBMIT_BAR_HEIGHT + 16}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingBottom:
            ESERVICE_SUBMIT_BAR_HEIGHT +
            (form.error ? ESERVICE_ERROR_HEIGHT : 0) +
            insets.bottom +
            24,
        }}
      >
        <View className={CONTENT}>
        <View onLayout={onField('provider')}>
        <SectionTitle>{t('walletSectionBanks')}</SectionTitle>
        <ProviderGrid
          options={BANK_OPTIONS}
          selectedId={form.providerId}
          onSelect={form.selectProvider}
        />

        <SectionTitle>{t('walletSectionLoad')}</SectionTitle>
        <ProviderGrid
          options={LOAD_OPTIONS}
          selectedId={form.providerId}
          onSelect={form.selectProvider}
          fallback="mobile"
        />

        <ProviderGrid
          options={otherOptions}
          selectedId={form.providerId}
          onSelect={form.selectProvider}
        />
        </View>

        <View onLayout={onField('name')}>
        <StyledText
          variant="semibold"
          className="text-sm text-ink-700 mt-5"
        >
          {t('walletNameLabel')}
        </StyledText>
        <TextInput
          ref={nameRef}
          value={form.name}
          onChangeText={form.changeName}
          accessibilityLabel={t('walletNameLabel')}
          className={`mt-2 bg-paper-50 border rounded-xl px-4 text-base text-ink-900 ${form.errorField === 'name' ? 'border-semantic-danger' : 'border-paper-300'}`}
          style={{ minHeight: 52 }}
        />
        <StyledText
          variant="regular"
          className={`text-xs mt-1 ${form.nameTaken ? 'text-semantic-warning-700' : 'text-ink-600'}`}
        >
          {form.nameTaken ? t('walletNameTaken') : t('walletNameHelp')}
        </StyledText>
        </View>

        <StyledText
          variant="semibold"
          className="text-sm text-ink-700 mt-4"
        >
          {t('walletBalanceLabel')}
        </StyledText>
        <TextInput
          value={form.balanceStr}
          onChangeText={form.setBalanceStr}
          keyboardType="decimal-pad"
          placeholder="0"
          accessibilityLabel={t('walletBalanceLabel')}
          className="mt-2 bg-paper-50 border border-paper-300 rounded-xl px-4 text-lg text-ink-900"
          style={{ minHeight: 52 }}
        />

        </View>
      </KeyboardAwareScrollView>

      <KeyboardStickyView enabled={!IS_IOS} offset={{ opened: insets.bottom }}>
        <View
          className="px-4 pt-3 bg-paper-50 border-t border-ink-100"
          style={{ paddingBottom: insets.bottom + 12 }}
        >
          <View className={CONTENT}>
            <EServiceSubmitBar
              label={form.isPending ? t('modalSaving') : t('walletSave')}
              loading={form.isPending}
              onPress={form.submit}
              error={form.error}
            />
          </View>
        </View>
      </KeyboardStickyView>

      {IS_IOS ? (
        <KeyboardToolbar theme={KEYBOARD_TOOLBAR_THEME} doneText={tc('done')} />
      ) : null}
    </SafeAreaView>
  );
}

export default withProf(NewWalletScreen, 'settings/e-services-wallet-new');
