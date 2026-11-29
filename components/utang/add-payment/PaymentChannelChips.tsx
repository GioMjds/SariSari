import { FontAwesome } from '@expo/vector-icons';
import { Control, Controller, useWatch } from 'react-hook-form';
import { Image, Pressable, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { StyledText } from '@/components/elements';
import { ICON_COLOR } from '@/lib/theme';
import { CHANNEL_OTHER, PAYMENT_CHANNELS } from '@/lib/payment-channels';
import { PaymentFormData } from './useAddPaymentForm';

interface PaymentChannelChipsProps {
  control: Control<PaymentFormData>;
}

/** PaymentChannelChips - bank or e-wallet used for a transfer; "Other" opens a text field. */
export function PaymentChannelChips({ control }: PaymentChannelChipsProps) {
  const { t } = useTranslation('utang');
  const method = useWatch({ control, name: 'paymentMethod' });
  const channel = useWatch({ control, name: 'channel' });

  if (method !== 'bank_transfer') return null;

  const options = [
    ...PAYMENT_CHANNELS,
    { id: CHANNEL_OTHER, label: t('addPaymentChannelOther'), logo: undefined },
  ];

  return (
    <View className="bg-paper-50 rounded-2xl border border-ink-100 shadow-paper p-4">
      <StyledText variant="semibold" className="text-ink-700 text-sm mb-2">
        {t('addPaymentChannelLabel')}
      </StyledText>

      <Controller
        control={control}
        name="channel"
        render={({ field: { onChange, value } }) => (
          <View accessibilityRole="radiogroup" className="flex-row flex-wrap gap-2">
            {options.map((option) => {
              const active = value === option.id;
              return (
                <Pressable
                  key={option.id}
                  onPress={() => onChange(option.id)}
                  accessibilityRole="radio"
                  accessibilityLabel={option.label}
                  accessibilityState={{ checked: active }}
                  className={`press-scale basis-[31%] grow items-center justify-center gap-1.5 p-2 min-h-[88px] rounded-xl border ${
                    active
                      ? 'bg-cinnamon-50 border-cinnamon-500'
                      : 'bg-paper-100 border-ink-200 active:bg-paper-200'
                  }`}
                >
                  {option.logo ? (
                    <Image
                      source={option.logo}
                      resizeMode="contain"
                      accessibilityIgnoresInvertColors
                      className="w-12 h-12 rounded-lg bg-white"
                    />
                  ) : (
                    <View className="w-12 h-12 rounded-lg bg-paper-200 items-center justify-center">
                      <FontAwesome name="bank" size={18} color={ICON_COLOR.inkMuted} />
                    </View>
                  )}
                  <StyledText
                    variant="extrabold"
                    numberOfLines={1}
                    className={`text-xs ${active ? 'text-cinnamon-700' : 'text-ink-700'}`}
                  >
                    {option.label}
                  </StyledText>
                </Pressable>
              );
            })}
          </View>
        )}
      />

      {channel === CHANNEL_OTHER ? (
        <Controller
          control={control}
          name="channelOther"
          render={({ field: { onChange, value } }) => (
            <TextInput
              value={value}
              onChangeText={onChange}
              autoFocus
              maxLength={40}
              placeholder={t('addPaymentChannelOtherPlaceholder')}
              placeholderTextColor={ICON_COLOR.inkFaint}
              accessibilityLabel={t('addPaymentChannelOtherPlaceholder')}
              className="mt-3 bg-paper-100 rounded-xl border border-ink-100 px-3 py-2.5 text-ink-900 text-base min-h-[44px]"
            />
          )}
        />
      ) : null}
    </View>
  );
}
