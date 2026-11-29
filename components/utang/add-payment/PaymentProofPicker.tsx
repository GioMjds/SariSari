import { FontAwesome } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { Control, Controller, useWatch } from 'react-hook-form';
import { Image, Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { StyledText } from '@/components/elements';
import { ICON_COLOR } from '@/lib/theme';
import { MAX_PAYMENT_PROOFS } from '@/lib/payment-channels';
import { PaymentFormData } from './useAddPaymentForm';

interface PaymentProofPickerProps {
  control: Control<PaymentFormData>;
}

/** PaymentProofPicker - up to 5 proof images; required for bank transfer, optional for cash. */
export function PaymentProofPicker({ control }: PaymentProofPickerProps) {
  const { t } = useTranslation('utang');
  const method = useWatch({ control, name: 'paymentMethod' });

  if (method === 'other') return null;
  const required = method === 'bank_transfer';

  return (
    <View className="bg-paper-50 rounded-2xl border border-ink-100 shadow-paper p-4">
      <View className="flex-row items-center justify-between mb-1">
        <StyledText variant="semibold" className="text-ink-700 text-sm">
          {t('addPaymentProofLabel')}
        </StyledText>
        <StyledText
          variant="extrabold"
          className={`text-xs ${required ? 'text-persimmon-700' : 'text-ink-500'}`}
        >
          {required
            ? t('addPaymentProofRequired')
            : t('addPaymentProofOptional')}
        </StyledText>
      </View>
      <StyledText variant="medium" className="text-ink-500 text-xs mb-3">
        {required ? t('addPaymentProofHint') : t('addPaymentProofHintCash')}
      </StyledText>

      <Controller
        control={control}
        name="proofUris"
        render={({ field: { onChange, value } }) => {
          const add = async () => {
            const result = await ImagePicker.launchImageLibraryAsync({
              mediaTypes: ['images'],
              allowsMultipleSelection: true,
              selectionLimit: MAX_PAYMENT_PROOFS - value.length,
              quality: 0.8,
            });
            if (result.canceled) return;
            const picked = result.assets.map((a) => a.uri);
            onChange([...value, ...picked].slice(0, MAX_PAYMENT_PROOFS));
          };

          return (
            <View className="flex-row flex-wrap gap-2">
              {value.map((uri) => (
                <View
                  key={uri}
                  className="relative w-16 h-16 rounded-xl overflow-hidden border border-paper-300"
                >
                  <Image source={{ uri }} className="w-full h-full" />
                  <Pressable
                    onPress={() => onChange(value.filter((u) => u !== uri))}
                    accessibilityRole="button"
                    accessibilityLabel={t('addPaymentProofRemove')}
                    hitSlop={8}
                    className="absolute top-0.5 right-0.5 bg-ink-900/70 rounded-full w-6 h-6 items-center justify-center"
                  >
                    <FontAwesome name="times" size={12} color={ICON_COLOR.paper} />
                  </Pressable>
                </View>
              ))}

              {value.length < MAX_PAYMENT_PROOFS ? (
                <Pressable
                  onPress={add}
                  accessibilityRole="button"
                  accessibilityLabel={t('addPaymentProofAdd')}
                  className="press-scale w-16 h-16 rounded-xl border border-dashed border-ink-300 items-center justify-center bg-paper-100"
                >
                  <FontAwesome name="image" size={16} color={ICON_COLOR.inkMuted} />
                  <StyledText variant="medium" className="text-xs text-ink-600 mt-1">
                    {value.length}/{MAX_PAYMENT_PROOFS}
                  </StyledText>
                </Pressable>
              ) : null}
            </View>
          );
        }}
      />
    </View>
  );
}
