import { StyledText } from '@/components/elements';
import { computeDigitalEffect, suggestServiceFee } from '@/lib/digitalServices';
import { formatPesos, tryParsePesosInput } from '@/lib/money';
import type {
  DigitalTransactionType,
  DigitalWallet,
  NewDigitalTransaction,
} from '@/types/digitalServices.types';
import * as ImagePicker from 'expo-image-picker';
import { FC, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from 'react-native';

interface Props {
  visible: boolean;
  wallets: DigitalWallet[];
  initialType?: DigitalTransactionType;
  onClose: () => void;
  onSubmit: (data: NewDigitalTransaction) => Promise<void>;
}

const TYPE_OPTIONS: {
  value: DigitalTransactionType;
  labelKey: string;
  amountKey: string;
}[] = [
  { value: 'cash_in', labelKey: 'typeCashIn', amountKey: 'amountCashIn' },
  { value: 'cash_out', labelKey: 'typeCashOut', amountKey: 'amountCashOut' },
  { value: 'eload', labelKey: 'typeEload', amountKey: 'amountEload' },
  {
    value: 'replenish',
    labelKey: 'typeReplenishShort',
    amountKey: 'amountReplenish',
  },
  {
    value: 'adjustment',
    labelKey: 'typeAdjustShort',
    amountKey: 'amountAdjustment',
  },
];

const Chip: FC<{
  label: string;
  selected: boolean;
  onPress: () => void;
}> = ({ label, selected, onPress }) => (
  <Pressable
    onPress={onPress}
    accessibilityRole="button"
    accessibilityState={{ selected }}
    style={{ minHeight: 44 }}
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

export const DigitalTransactionModal: FC<Props> = ({
  visible,
  wallets,
  initialType = 'cash_in',
  onClose,
  onSubmit,
}) => {
  const { t } = useTranslation('eServices');
  const [type, setType] = useState<DigitalTransactionType>(initialType);
  const [walletId, setWalletId] = useState<number | null>(null);
  const [amountStr, setAmountStr] = useState('');
  const [feeStr, setFeeStr] = useState('');
  const [feeTouched, setFeeTouched] = useState(false);
  const [fromDrawer, setFromDrawer] = useState(true);
  const [removeFloat, setRemoveFloat] = useState(false);
  const [phone, setPhone] = useState('');
  const [reference, setReference] = useState('');
  const [proofUri, setProofUri] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    setType(initialType);
    setWalletId(wallets[0]?.id ?? null);
    setAmountStr('');
    setFeeStr('');
    setFeeTouched(false);
    setFromDrawer(true);
    setRemoveFloat(false);
    setPhone('');
    setReference('');
    setProofUri(null);
    setNote('');
    setError(null);
    setLoading(false);
  }, [visible, initialType, wallets]);

  const amount = Math.round(tryParsePesosInput(amountStr));
  const showFee = type !== 'replenish' && type !== 'adjustment';
  const proofRequired = type === 'cash_in' || type === 'cash_out';
  const amountLabel = t(
    TYPE_OPTIONS.find((o) => o.value === type)?.amountKey ?? 'amountCashIn',
  );

  const handleAmountChange = (value: string) => {
    setAmountStr(value);
    if (!feeTouched) {
      const suggested = suggestServiceFee(
        type,
        Math.round(tryParsePesosInput(value)),
      );
      setFeeStr(suggested > 0 ? String(suggested) : '');
    }
  };

  const handleTypeChange = (next: DigitalTransactionType) => {
    setType(next);
    setError(null);
    if (!feeTouched) {
      const suggested = suggestServiceFee(next, amount);
      setFeeStr(suggested > 0 ? String(suggested) : '');
    }
  };

  const pickProof = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
    });
    const uri = result.canceled ? undefined : result.assets[0]?.uri;
    if (uri) setProofUri(uri);
  };

  const draft = useMemo((): NewDigitalTransaction | null => {
    if (walletId === null || amount <= 0) return null;
    const base: NewDigitalTransaction = {
      walletId,
      transactionType: type,
      principalAmount: amount as NewDigitalTransaction['principalAmount'],
      referenceNumber: reference,
      customerPhone: phone,
      proofUri,
      note,
    };
    if (type === 'adjustment') {
      return { ...base, adjustmentDelta: removeFloat ? -amount : amount };
    }
    if (type === 'replenish') return { ...base, fundedFromDrawer: fromDrawer };
    return {
      ...base,
      serviceFee: Math.round(
        tryParsePesosInput(feeStr),
      ) as NewDigitalTransaction['principalAmount'],
    };
  }, [
    walletId,
    amount,
    type,
    reference,
    phone,
    proofUri,
    note,
    removeFloat,
    fromDrawer,
    feeStr,
  ]);

  const preview = useMemo(() => {
    if (!draft) return null;
    try {
      return computeDigitalEffect(draft);
    } catch {
      return null;
    }
  }, [draft]);

  const handleSubmit = async () => {
    if (walletId === null) {
      setError(t('addWalletFirst'));
      return;
    }
    if (!draft) {
      setError(t('modalNeedAmount'));
      return;
    }
    if (showFee && !phone.trim()) {
      setError(t('modalNeedPhone'));
      return;
    }
    if (proofRequired && !proofUri) {
      setError(t('modalNeedProof'));
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await onSubmit(draft);
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : t('modalSaveFailed'));
    } finally {
      setLoading(false);
    }
  };

  const drawerLine = preview
    ? preview.cashDrawerDelta === 0
      ? t('previewDrawerNone')
      : t(
          preview.cashDrawerDelta > 0
            ? 'previewDrawerGets'
            : 'previewDrawerGives',
          { amount: formatPesos(Math.abs(preview.cashDrawerDelta)) },
        )
    : null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1 justify-end bg-black/40"
      >
        <View className="bg-paper-100 rounded-t-3xl max-h-[90%]">
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ padding: 20, paddingBottom: 32 }}
          >
            <StyledText variant="extrabold" className="text-xl text-ink-900">
              {t('modalTitle')}
            </StyledText>

            <View className="flex-row flex-wrap mt-4">
              {TYPE_OPTIONS.map((o) => (
                <Chip
                  key={o.value}
                  label={t(o.labelKey)}
                  selected={type === o.value}
                  onPress={() => handleTypeChange(o.value)}
                />
              ))}
            </View>

            <StyledText
              variant="semibold"
              className="text-sm text-ink-700 mt-3"
            >
              {t('modalWallet')}
            </StyledText>
            <View className="flex-row flex-wrap mt-2">
              {wallets.map((w) => (
                <Chip
                  key={w.id}
                  label={w.name}
                  selected={walletId === w.id}
                  onPress={() => setWalletId(w.id)}
                />
              ))}
            </View>

            <StyledText
              variant="semibold"
              className="text-sm text-ink-700 mt-3"
            >
              {amountLabel}
            </StyledText>
            <TextInput
              value={amountStr}
              onChangeText={handleAmountChange}
              keyboardType="decimal-pad"
              placeholder="0"
              accessibilityLabel={amountLabel}
              className="mt-2 bg-paper-50 border border-paper-300 rounded-xl px-4 text-lg text-ink-900"
              style={{ minHeight: 52 }}
            />

            {showFee ? (
              <>
                <StyledText
                  variant="semibold"
                  className="text-sm text-ink-700 mt-3"
                >
                  {t('modalFee')}
                </StyledText>
                <TextInput
                  value={feeStr}
                  onChangeText={(v) => {
                    setFeeTouched(true);
                    setFeeStr(v);
                  }}
                  keyboardType="decimal-pad"
                  placeholder="0"
                  accessibilityLabel={t('modalFeeLabel')}
                  className="mt-2 bg-paper-50 border border-paper-300 rounded-xl px-4 text-lg text-ink-900"
                  style={{ minHeight: 52 }}
                />
              </>
            ) : null}

            {type === 'replenish' ? (
              <View className="flex-row flex-wrap mt-3">
                <Chip
                  label={t('modalFromDrawer')}
                  selected={fromDrawer}
                  onPress={() => setFromDrawer(true)}
                />
                <Chip
                  label={t('modalFromOther')}
                  selected={!fromDrawer}
                  onPress={() => setFromDrawer(false)}
                />
              </View>
            ) : null}

            {type === 'adjustment' ? (
              <View className="flex-row flex-wrap mt-3">
                <Chip
                  label={t('modalAddToBalance')}
                  selected={!removeFloat}
                  onPress={() => setRemoveFloat(false)}
                />
                <Chip
                  label={t('modalRemoveFromBalance')}
                  selected={removeFloat}
                  onPress={() => setRemoveFloat(true)}
                />
              </View>
            ) : null}

            {showFee ? (
              <>
                <StyledText
                  variant="semibold"
                  className="text-sm text-ink-700 mt-3"
                >
                  {t('modalPhone')}
                </StyledText>
                <TextInput
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                  accessibilityLabel={t('modalPhone')}
                  className="mt-2 bg-paper-50 border border-paper-300 rounded-xl px-4 text-base text-ink-900"
                  style={{ minHeight: 48 }}
                />

                <View className="flex-row items-center justify-between mt-3">
                  <StyledText
                    variant="semibold"
                    className="text-sm text-ink-700"
                  >
                    {t('proofLabel')}
                  </StyledText>
                  <StyledText
                    variant="extrabold"
                    className={`text-xs ${proofRequired ? 'text-persimmon-700' : 'text-ink-500'}`}
                  >
                    {proofRequired ? t('proofRequired') : t('proofOptional')}
                  </StyledText>
                </View>
                <StyledText variant="medium" className="text-xs text-ink-500">
                  {t('proofHint')}
                </StyledText>
                <View className="flex-row items-center mt-2">
                  {proofUri ? (
                    <Image
                      source={{ uri: proofUri }}
                      className="w-16 h-16 rounded-xl border border-paper-300 mr-3"
                      accessibilityLabel={t('proofImageLabel')}
                    />
                  ) : null}
                  <Pressable
                    onPress={pickProof}
                    accessibilityRole="button"
                    style={{ minHeight: 48 }}
                    className="px-4 rounded-xl border border-dashed border-ink-300 bg-paper-50 justify-center active:opacity-70"
                  >
                    <StyledText variant="semibold" className="text-ink-900">
                      {proofUri ? t('proofChange') : t('proofAdd')}
                    </StyledText>
                  </Pressable>
                  {proofUri ? (
                    <Pressable
                      onPress={() => setProofUri(null)}
                      accessibilityRole="button"
                      style={{ minHeight: 48 }}
                      className="px-3 justify-center active:opacity-70"
                    >
                      <StyledText
                        variant="semibold"
                        className="text-persimmon-700"
                      >
                        {t('proofRemove')}
                      </StyledText>
                    </Pressable>
                  ) : null}
                </View>

                <StyledText
                  variant="semibold"
                  className="text-sm text-ink-700 mt-3"
                >
                  {t('modalReference')}
                </StyledText>
                <TextInput
                  value={reference}
                  onChangeText={setReference}
                  autoCapitalize="characters"
                  accessibilityLabel={t('modalReference')}
                  className="mt-2 bg-paper-50 border border-paper-300 rounded-xl px-4 text-base text-ink-900"
                  style={{ minHeight: 48 }}
                />
              </>
            ) : null}

            <StyledText
              variant="semibold"
              className="text-sm text-ink-700 mt-3"
            >
              {t('modalNote')}
            </StyledText>
            <TextInput
              value={note}
              onChangeText={setNote}
              accessibilityLabel={t('modalNote')}
              className="mt-2 bg-paper-50 border border-paper-300 rounded-xl px-4 text-base text-ink-900"
              style={{ minHeight: 48 }}
            />

            {preview ? (
              <View className="mt-4 bg-paper-50 border border-paper-300 rounded-xl p-3">
                <StyledText variant="regular" className="text-sm text-ink-700">
                  {t('previewWallet', {
                    sign: preview.walletDelta >= 0 ? '+' : '-',
                    amount: formatPesos(Math.abs(preview.walletDelta)),
                  })}
                </StyledText>
                <StyledText variant="regular" className="text-sm text-ink-700">
                  {drawerLine}
                </StyledText>
                {preview.serviceFee > 0 ? (
                  <StyledText
                    variant="semibold"
                    className="text-sm text-ink-900"
                  >
                    {t('previewIncome', {
                      amount: formatPesos(preview.serviceFee),
                    })}
                  </StyledText>
                ) : null}
              </View>
            ) : null}

            {error ? (
              <StyledText
                variant="semibold"
                className="text-sm text-semantic-danger mt-3"
              >
                {error}
              </StyledText>
            ) : null}

            <View className="flex-row gap-3 mt-5">
              <Pressable
                onPress={onClose}
                accessibilityRole="button"
                style={{ minHeight: 48 }}
                className="flex-1 items-center justify-center rounded-xl bg-paper-50 border border-paper-300 active:opacity-70"
              >
                <StyledText variant="extrabold" className="text-ink-900">
                  {t('modalCancel')}
                </StyledText>
              </Pressable>
              <Pressable
                onPress={handleSubmit}
                disabled={loading}
                accessibilityRole="button"
                style={{ minHeight: 48 }}
                className="flex-1 items-center justify-center rounded-xl bg-persimmon-600 active:opacity-80"
              >
                <StyledText variant="extrabold" className="text-paper-50">
                  {loading ? t('modalSaving') : t('modalSave')}
                </StyledText>
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};
