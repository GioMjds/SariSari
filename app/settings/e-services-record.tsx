import { StyledText } from '@/components/elements';
import { MoreDetailHeader } from '@/components/more';
import {
  EServiceSubmitBar,
  ESERVICE_ERROR_HEIGHT,
  ESERVICE_SUBMIT_BAR_HEIGHT,
} from '@/components/services/EServiceSubmitBar';
import {
  ProviderGrid,
  type ProviderOption,
} from '@/components/services/ProviderGrid';
import {
  type RecordField,
  TYPE_OPTIONS,
  useRecordEServiceForm,
} from '@/components/services/useRecordEServiceForm';
import { useScrollToField } from '@/components/services/useScrollToField';
import { E_LOAD_NETWORKS } from '@/lib/eload-networks';
import { formatPesos } from '@/lib/money';
import { KEYBOARD_TOOLBAR_THEME } from '@/lib/theme';
import type { DigitalTransactionType } from '@/types/digitalServices.types';
import { withProf } from '@/utils/perf';
import { Href, useLocalSearchParams, useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, Pressable, TextInput, View } from 'react-native';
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
const INPUT =
  'mt-2 bg-paper-50 border border-paper-300 rounded-xl px-4 text-base text-ink-900';
const NETWORK_OPTIONS: ProviderOption[] = E_LOAD_NETWORKS.map((n) => ({
  id: n.id,
  label: n.label,
  logoId: n.id,
}));

function Label({ children }: { children: string }) {
  return (
    <StyledText variant="semibold" className="text-sm text-ink-700 mt-4">
      {children}
    </StyledText>
  );
}

function Chip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      style={{ minHeight: 48 }}
      className={`px-4 rounded-xl border justify-center mr-2 mb-2 ${
        selected
          ? 'bg-persimmon-600 border-persimmon-600'
          : 'bg-paper-50 border-paper-300'
      }`}
    >
      <StyledText
        variant="semibold"
        className={selected ? 'text-paper-50' : 'text-ink-900'}
      >
        {label}
      </StyledText>
    </Pressable>
  );
}

function RecordEServiceScreen() {
  const { t } = useTranslation('eServices');
  const { t: tc } = useTranslation('common');
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { type: typeParam } = useLocalSearchParams<{
    type?: DigitalTransactionType;
  }>();
  const form = useRecordEServiceForm(typeParam ?? 'cash_in');
  const { scrollRef, onField, scrollTo } = useScrollToField<RecordField>(16);
  const amountRef = useRef<TextInput>(null);
  const phoneRef = useRef<TextInput>(null);
  const inputClass = (field: RecordField, extra = '') =>
    `${form.errorField === field ? INPUT.replace('border-paper-300', 'border-semantic-danger') : INPUT} ${extra}`;

  // Bring the field that failed into view, and open the keyboard on text fields.
  useEffect(() => {
    if (!form.errorField) return;
    scrollTo(form.errorField);
    if (form.errorField === 'amount') amountRef.current?.focus();
    if (form.errorField === 'phone') phoneRef.current?.focus();
  }, [form.errorTick, form.errorField, scrollTo]);

  const walletOptions: ProviderOption[] = form.wallets.map((w) => ({
    id: String(w.id),
    label: w.name,
    ...(w.provider ? { logoId: w.provider } : {}),
  }));

  return (
    <SafeAreaView className="flex-1 bg-paper-200" edges={['top']}>
      <MoreDetailHeader
        title={t('modalTitle')}
        subtitle={t('recordSubtitle')}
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
          paddingTop: 16,
          paddingBottom:
            ESERVICE_SUBMIT_BAR_HEIGHT +
            (form.error ? ESERVICE_ERROR_HEIGHT : 0) +
            insets.bottom +
            24,
        }}
      >
        <View className={CONTENT}>
        <View className="flex-row flex-wrap">
          {TYPE_OPTIONS.map((o) => (
            <Chip
              key={o.value}
              label={t(o.labelKey)}
              selected={form.type === o.value}
              onPress={() => form.changeType(o.value)}
            />
          ))}
        </View>

        <View onLayout={onField('wallet')}>
        <Label>{t('modalWallet')}</Label>
        <View className="mt-2">
          {walletOptions.length === 0 ? (
            <Pressable
              onPress={() =>
                router.push('/settings/e-services-wallet-new' as Href)
              }
              accessibilityRole="button"
              style={{ minHeight: 48 }}
              className="rounded-xl border border-dashed border-ink-300 items-center justify-center active:opacity-70"
            >
              <StyledText variant="semibold" className="text-persimmon-700">
                {t('recordAddWallet')}
              </StyledText>
            </Pressable>
          ) : (
            <ProviderGrid
              options={walletOptions}
              selectedId={
                form.selectedWalletId === null
                  ? null
                  : String(form.selectedWalletId)
              }
              onSelect={(o) => form.setWalletId(Number(o.id))}
            />
          )}
        </View>
        </View>

        {form.type === 'eload' ? (
          <>
            <Label>{t('recordNetwork')}</Label>
            <View className="mt-2">
              <ProviderGrid
                options={NETWORK_OPTIONS}
                selectedId={form.network}
                onSelect={(o) =>
                  form.setNetwork(form.network === o.id ? null : o.id)
                }
                fallback="mobile"
              />
            </View>
          </>
        ) : null}

        <View onLayout={onField('amount')}>
          <Label>{form.amountLabel}</Label>
          <TextInput
            ref={amountRef}
            value={form.amountStr}
            onChangeText={form.changeAmount}
            keyboardType="decimal-pad"
            placeholder="0"
            accessibilityLabel={form.amountLabel}
            className={inputClass('amount', 'text-lg')}
            style={{ minHeight: 52 }}
          />
        </View>

        {form.showFee ? (
          <>
            <Label>{t('modalFee')}</Label>
            <TextInput
              value={form.feeStr}
              onChangeText={form.changeFee}
              keyboardType="decimal-pad"
              placeholder="0"
              accessibilityLabel={t('modalFeeLabel')}
              className={`${INPUT} text-lg`}
              style={{ minHeight: 52 }}
            />
          </>
        ) : null}

        {form.type === 'replenish' ? (
          <View className="flex-row flex-wrap mt-3">
            <Chip
              label={t('modalFromDrawer')}
              selected={form.fromDrawer}
              onPress={() => form.setFromDrawer(true)}
            />
            <Chip
              label={t('modalFromOther')}
              selected={!form.fromDrawer}
              onPress={() => form.setFromDrawer(false)}
            />
          </View>
        ) : null}

        {form.type === 'adjustment' ? (
          <View className="flex-row flex-wrap mt-3">
            <Chip
              label={t('modalAddToBalance')}
              selected={!form.removeFloat}
              onPress={() => form.setRemoveFloat(false)}
            />
            <Chip
              label={t('modalRemoveFromBalance')}
              selected={form.removeFloat}
              onPress={() => form.setRemoveFloat(true)}
            />
          </View>
        ) : null}

        {form.showFee ? (
          <>
            <View onLayout={onField('phone')}>
              <Label>{t('modalPhone')}</Label>
              <TextInput
                ref={phoneRef}
                value={form.phone}
                onChangeText={form.changePhone}
                keyboardType="phone-pad"
                accessibilityLabel={t('modalPhone')}
                className={inputClass('phone')}
                style={{ minHeight: 52 }}
              />
              <StyledText variant="regular" className="text-xs text-ink-600 mt-1">
                {t('modalPhoneHelp')}
              </StyledText>
            </View>

            <View onLayout={onField('proof')}>
            <View className="flex-row items-center justify-between mt-4">
              <StyledText
                variant="semibold"
                className={`text-sm ${form.errorField === 'proof' ? 'text-semantic-danger' : 'text-ink-700'}`}
              >
                {t('proofLabel')}
              </StyledText>
              <StyledText
                variant="extrabold"
                className={`text-xs ${form.proofRequired ? 'text-persimmon-700' : 'text-ink-500'}`}
              >
                {form.proofRequired ? t('proofRequired') : t('proofOptional')}
              </StyledText>
            </View>
            <StyledText variant="medium" className="text-xs text-ink-500">
              {t('proofHint')}
            </StyledText>
            <View className="flex-row items-center mt-2">
              {form.proofUri ? (
                <Image
                  source={{ uri: form.proofUri }}
                  contentFit="cover"
                  accessibilityLabel={t('proofImageLabel')}
                  style={{
                    width: 64,
                    height: 64,
                    borderRadius: 12,
                    marginRight: 12,
                  }}
                />
              ) : null}
              <Pressable
                onPress={form.pickProof}
                accessibilityRole="button"
                style={{ minHeight: 48 }}
                className="px-4 rounded-xl border border-dashed border-ink-300 bg-paper-50 justify-center active:opacity-70"
              >
                <StyledText variant="semibold" className="text-ink-900">
                  {form.proofUri ? t('proofChange') : t('proofAdd')}
                </StyledText>
              </Pressable>
              {form.proofUri ? (
                <Pressable
                  onPress={() => form.setProofUri(null)}
                  accessibilityRole="button"
                  style={{ minHeight: 48 }}
                  className="px-3 justify-center active:opacity-70"
                >
                  <StyledText variant="semibold" className="text-persimmon-700">
                    {t('proofRemove')}
                  </StyledText>
                </Pressable>
              ) : null}
            </View>
            </View>

            <Label>{t('modalReference')}</Label>
            <TextInput
              value={form.reference}
              onChangeText={form.setReference}
              autoCapitalize="characters"
              accessibilityLabel={t('modalReference')}
              className={INPUT}
              style={{ minHeight: 52 }}
            />
          </>
        ) : null}

        <Label>{t('modalNote')}</Label>
        <TextInput
          value={form.note}
          onChangeText={form.setNote}
          accessibilityLabel={t('modalNote')}
          className={INPUT}
          style={{ minHeight: 52 }}
        />

        {form.preview ? (
          <View className="mt-4 bg-paper-50 border border-paper-300 rounded-xl p-3">
            <StyledText variant="regular" className="text-sm text-ink-700">
              {t('previewWallet', {
                sign: form.preview.walletDelta >= 0 ? '+' : '-',
                amount: formatPesos(Math.abs(form.preview.walletDelta)),
              })}
            </StyledText>
            <StyledText variant="regular" className="text-sm text-ink-700">
              {form.preview.cashDrawerDelta === 0
                ? t('previewDrawerNone')
                : t(
                    form.preview.cashDrawerDelta > 0
                      ? 'previewDrawerGets'
                      : 'previewDrawerGives',
                    {
                      amount: formatPesos(Math.abs(form.preview.cashDrawerDelta)),
                    },
                  )}
            </StyledText>
            {form.preview.serviceFee > 0 ? (
              <StyledText variant="semibold" className="text-sm text-ink-900">
                {t('previewIncome', {
                  amount: formatPesos(form.preview.serviceFee),
                })}
              </StyledText>
            ) : null}
          </View>
        ) : null}

        </View>
      </KeyboardAwareScrollView>

      <KeyboardStickyView enabled={!IS_IOS} offset={{ opened: insets.bottom }}>
        <View
          className="px-4 pt-3 bg-paper-50 border-t border-ink-100"
          style={{ paddingBottom: insets.bottom + 12 }}
        >
          <View className={CONTENT}>
            <EServiceSubmitBar
              label={form.isPending ? t('modalSaving') : t('modalSave')}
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

export default withProf(RecordEServiceScreen, 'settings/e-services-record');
