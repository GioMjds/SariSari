import { StyledText } from '@/components/elements';
import { ICON_COLOR } from '@/lib/theme';
import type {
  PriceCorrectionReasonCode,
  RefundReasonCode,
  VoidReasonCode,
} from '@/types/corrections.types';
import { FontAwesome } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { memo } from 'react';
import { Controller, type Control } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import type { CorrectionUiMode } from './correctionImpact';
import type { SaleCorrectionFormData } from './useSaleCorrection';

type IconName = keyof typeof FontAwesome.glyphMap;
interface ReasonOption<T extends string> {
  value: T;
  icon: IconName;
}

// Static so the lists are never rebuilt per render. Labels come from the corrections namespace.
const REASONS: Record<
  CorrectionUiMode,
  readonly ReasonOption<
    VoidReasonCode | RefundReasonCode | PriceCorrectionReasonCode
  >[]
> = {
  void: [
    { value: 'customer_changed_mind', icon: 'user-times' },
    { value: 'wrong_item_scanned', icon: 'barcode' },
    { value: 'misprinted_price', icon: 'tag' },
    { value: 'other', icon: 'ellipsis-h' },
  ],
  refund: [
    { value: 'returned_damaged', icon: 'exclamation-circle' },
    { value: 'returned_other', icon: 'refresh' },
  ],
  price: [
    { value: 'misprinted_price', icon: 'tag' },
    { value: 'shelf_price_changed', icon: 'shopping-basket' },
  ],
};

const SELECTED = {
  void: { row: 'bg-semantic-danger-50 border-semantic-danger', box: 'bg-semantic-danger', dot: 'border-semantic-danger bg-semantic-danger' },
  refund: { row: 'bg-cinnamon-50 border-cinnamon-500', box: 'bg-cinnamon-500', dot: 'border-cinnamon-500 bg-cinnamon-500' },
  price: { row: 'bg-cinnamon-50 border-cinnamon-500', box: 'bg-cinnamon-500', dot: 'border-cinnamon-500 bg-cinnamon-500' },
} as const;

interface SaleCorrectionReasonPickerProps {
  control: Control<SaleCorrectionFormData>;
  mode: CorrectionUiMode;
}

// Single-choice reason list. It owns its field via Controller, so a pick re-renders only this card.
export const SaleCorrectionReasonPicker = memo(function SaleCorrectionReasonPicker({
  control,
  mode,
}: SaleCorrectionReasonPickerProps) {
  const { t } = useTranslation('corrections');
  const tone = SELECTED[mode];

  return (
    <View className="bg-paper-50 rounded-2xl border border-ink-100 shadow-paper p-4">
      <StyledText variant="extrabold" className="text-cinnamon-500 label-caps">
        {t('reason_label')} *
      </StyledText>
      <StyledText variant="regular" className="text-ink-500 text-xs mt-0.5 mb-3">
        {t(`sc_reason_hint_${mode}`)}
      </StyledText>

      <Controller
        control={control}
        name="reason"
        rules={{ required: t('sc_reason_required') }}
        render={({ field: { value, onChange }, fieldState: { error } }) => (
          <View>
            <View accessibilityRole="radiogroup" className="gap-2">
              {REASONS[mode].map((opt) => {
                const selected = value === opt.value;
                const label = t(`reason_${opt.value}`);
                return (
                  <Pressable
                    key={opt.value}
                    onPress={() => {
                      Haptics.selectionAsync().catch(() => {});
                      onChange(opt.value);
                    }}
                    accessibilityRole="radio"
                    accessibilityLabel={label}
                    accessibilityState={{ selected }}
                    className={`min-h-12 px-3 py-2.5 rounded-xl border flex-row items-center justify-between ${
                      selected
                        ? tone.row
                        : 'bg-paper-100 border-ink-100 active:bg-paper-200'
                    }`}
                  >
                    <View className="flex-row items-center flex-1 gap-3">
                      <View
                        className={`w-8 h-8 rounded-lg items-center justify-center ${
                          selected ? tone.box : 'bg-paper-200 border border-ink-100'
                        }`}
                      >
                        <FontAwesome
                          name={opt.icon}
                          size={13}
                          color={selected ? ICON_COLOR.paper : ICON_COLOR.inkMuted}
                        />
                      </View>
                      <StyledText
                        variant={selected ? 'extrabold' : 'medium'}
                        className="text-ink-900 text-sm shrink"
                      >
                        {label}
                      </StyledText>
                    </View>
                    <View
                      className={`w-5 h-5 rounded-full border items-center justify-center ml-2 ${
                        selected ? tone.dot : 'border-ink-300 bg-paper-50'
                      }`}
                    >
                      {selected && (
                        <FontAwesome name="check" size={10} color={ICON_COLOR.paper} />
                      )}
                    </View>
                  </Pressable>
                );
              })}
            </View>
            {error && (
              <StyledText
                variant="medium"
                className="text-semantic-danger text-xs mt-2 px-1"
                accessibilityRole="alert"
              >
                {error.message}
              </StyledText>
            )}
          </View>
        )}
      />
    </View>
  );
});
