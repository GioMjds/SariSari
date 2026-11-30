import { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import { MotiView } from 'moti';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StyledText } from '@/components/elements';
import { useOwnerPinGuard } from '@/hooks/useOwnerPinGuard';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import type { OverrideReasonCode } from '@/types/credits.types';

export interface OverrideReasonResult {
  code: OverrideReasonCode;
  note: string | null;
}

export interface OverrideReasonModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (result: OverrideReasonResult) => void;
}

/** utang locale key for each reason's title; the description is the key plus "Desc". */
export const OVERRIDE_REASON_KEYS = {
  regular_customer: 'overrideReasonRegularCustomer',
  long_term_suki: 'overrideReasonLongTermSuki',
  partial_payment_promised: 'overrideReasonPartialPayment',
  owner_discretion: 'overrideReasonOwnerDiscretion',
  other: 'overrideReasonOther',
} satisfies Record<OverrideReasonCode, string>;

const REASONS = [
  { code: 'regular_customer', icon: 'user' },
  { code: 'long_term_suki', icon: 'heart' },
  { code: 'partial_payment_promised', icon: 'money' },
  { code: 'owner_discretion', icon: 'shield' },
  { code: 'other', icon: 'pencil' },
] as const satisfies readonly { code: OverrideReasonCode; icon: string }[];

const ICON_INK = '#564E45';
const ICON_ACTIVE = '#A1370C';

export function OverrideReasonModal({
  visible,
  onClose,
  onSubmit,
}: OverrideReasonModalProps) {
  const { t } = useTranslation('utang');
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  const { runWithPinGuard } = useOwnerPinGuard();
  const [selectedCode, setSelectedCode] = useState<OverrideReasonCode | null>(
    null,
  );
  const [note, setNote] = useState('');

  // Start fresh each time the sheet opens.
  useEffect(() => {
    if (!visible) {
      setSelectedCode(null);
      setNote('');
    }
  }, [visible]);

  const askPin = (code: OverrideReasonCode, noteText: string | null) =>
    runWithPinGuard({
      actionId: 'credit_limit_override',
      title: t('overridePinTitle'),
      actionDescription: t('overridePinDesc', {
        reason: t(OVERRIDE_REASON_KEYS[code]),
      }),
      onApproved: () => onSubmit({ code, note: noteText }),
    });

  const handleSelect = (code: OverrideReasonCode) => {
    if (code === 'other') setSelectedCode(selectedCode === 'other' ? null : code);
    else askPin(code, null);
  };

  const trimmedNote = note.trim();

  // A native Modal, so it draws above the checkout Modal instead of behind it.
  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1 bg-black/50 justify-end"
      >
        <Pressable
          onPress={onClose}
          accessible={false}
          importantForAccessibility="no"
          className="flex-1"
        />
        <MotiView
          from={{ translateY: 600 }}
          animate={{ translateY: 0 }}
          transition={{ type: 'timing', duration: reducedMotion ? 0 : 250 }}
          accessibilityViewIsModal
          style={{ maxHeight: '88%', paddingBottom: Math.max(insets.bottom, 16) }}
          className="bg-paper-50 rounded-t-2xl border-t border-paper-300"
        >
          <View className="items-center pt-2">
            <View className="w-10 h-1 rounded-full bg-paper-400" />
          </View>

          <View className="flex-row items-start px-5 pt-3 pb-3">
            <View className="w-11 h-11 rounded-full bg-persimmon-50 items-center justify-center mr-3">
              <FontAwesome name="lock" size={18} color="#C8460F" />
            </View>
            <View className="flex-1 mr-3">
              <StyledText
                variant="extrabold"
                accessibilityRole="header"
                className="text-ink-900 text-lg"
              >
                {t('guardOwnerApproval')}
              </StyledText>
              <StyledText variant="regular" className="text-ink-600 text-sm mt-0.5">
                {t('overrideSubtitle')}
              </StyledText>
            </View>
            <Pressable
              onPress={onClose}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={t('overrideClose')}
              className="w-11 h-11 rounded-full bg-paper-100 border border-paper-300 items-center justify-center active:bg-paper-300"
            >
              <FontAwesome name="times" size={16} color="#28231D" />
            </Pressable>
          </View>

          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerClassName="px-5 pb-2 gap-y-2"
          >
            {REASONS.map(({ code, icon }) => {
              const key = OVERRIDE_REASON_KEYS[code];
              const active = selectedCode === code;
              const title = t(key);
              const description = t(`${key}Desc`);
              return (
                <Pressable
                  key={code}
                  onPress={() => handleSelect(code)}
                  accessibilityRole="button"
                  accessibilityLabel={`${title}. ${description}`}
                  accessibilityState={{ selected: active }}
                  className={`flex-row items-center min-h-[64px] px-3 py-2.5 rounded-2xl border ${
                    active
                      ? 'border-persimmon-500 bg-persimmon-50'
                      : 'border-paper-300 bg-paper-50 active:bg-paper-100'
                  }`}
                >
                  <View
                    className={`w-10 h-10 rounded-full items-center justify-center ${
                      active ? 'bg-persimmon-100' : 'bg-paper-100'
                    }`}
                  >
                    <FontAwesome
                      name={icon}
                      size={16}
                      color={active ? ICON_ACTIVE : ICON_INK}
                    />
                  </View>
                  <View className="flex-1 mx-3">
                    <StyledText variant="semibold" className="text-ink-900 text-[15px]">
                      {title}
                    </StyledText>
                    <StyledText variant="regular" className="text-ink-600 text-xs mt-0.5">
                      {description}
                    </StyledText>
                  </View>
                  <FontAwesome
                    name={
                      code === 'other'
                        ? active
                          ? 'chevron-up'
                          : 'chevron-down'
                        : 'chevron-right'
                    }
                    size={12}
                    color="#7A7165"
                  />
                </Pressable>
              );
            })}

            {selectedCode === 'other' && (
              <View className="gap-y-3 pt-1">
                <View>
                  <StyledText variant="semibold" className="text-ink-700 text-sm mb-1.5">
                    {t('overrideNoteLabel')}
                  </StyledText>
                  <TextInput
                    value={note}
                    onChangeText={setNote}
                    placeholder={t('overrideNotePlaceholder')}
                    placeholderTextColor="#7A7165"
                    accessibilityLabel={t('overrideNoteLabel')}
                    multiline
                    textAlignVertical="top"
                    className="border border-paper-400 bg-paper-50 rounded-xl p-3 text-base text-ink-900 min-h-[88px]"
                  />
                </View>
                <Pressable
                  onPress={() => askPin('other', trimmedNote)}
                  disabled={!trimmedNote}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: !trimmedNote }}
                  className={`min-h-[48px] rounded-xl items-center justify-center ${
                    trimmedNote
                      ? 'bg-persimmon-600 active:bg-persimmon-700'
                      : 'bg-paper-300'
                  }`}
                >
                  <StyledText
                    variant="extrabold"
                    className={`text-base ${trimmedNote ? 'text-paper-50' : 'text-ink-600'}`}
                  >
                    {t('overrideContinue')}
                  </StyledText>
                </Pressable>
              </View>
            )}
          </ScrollView>

          <View className="flex-row items-center justify-center px-5 pt-3">
            <FontAwesome name="shield" size={12} color="#7A7165" />
            <StyledText variant="regular" className="text-ink-600 text-xs ml-2">
              {t('overridePinHint')}
            </StyledText>
          </View>
        </MotiView>
      </KeyboardAvoidingView>
    </Modal>
  );
}
