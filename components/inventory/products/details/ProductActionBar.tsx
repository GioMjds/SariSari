import { Ionicons } from '@expo/vector-icons';
import { memo } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { StyledText } from '@/components/elements';

interface ProductActionBarProps {
  onRestock: () => void;
  onAdjust: () => void;
  onDamaged: () => void;
  /** True while a stocktake is open: Adjust and Damaged are blocked, Restock stays open for deliveries. */
  paused?: boolean;
}

// Pinned under every tab so the daily stock actions stay in thumb reach.
export const ProductActionBar = memo(function ProductActionBar({
  onRestock,
  onAdjust,
  onDamaged,
  paused = false,
}: ProductActionBarProps) {
  const { t } = useTranslation('inventory');
  const { t: tStocktake } = useTranslation('stocktake');

  return (
    <View className="px-4 pt-3 pb-3 gap-y-2">
      {paused ? (
        <View
          accessibilityRole="alert"
          className="flex-row items-center gap-x-2 px-3 py-2.5 rounded-xl bg-semantic-warning-50 border border-semantic-warning-100"
        >
          <Ionicons
            name="pause-circle-outline"
            size={18}
            className="text-semantic-warning-700"
          />
          <StyledText variant="medium" className="flex-1 text-xs text-ink-800">
            {tStocktake('correctionsPausedBanner')}
          </StyledText>
        </View>
      ) : null}
      <View className="flex-row items-stretch gap-2">
        <Pressable
          onPress={onRestock}
          accessibilityRole="button"
          className="flex-[2] min-h-[52px] rounded-xl bg-persimmon-500 flex-row items-center justify-center active:bg-persimmon-700"
        >
          <Ionicons name="add-circle" size={20} className="text-paper-50" />
          <StyledText
            variant="extrabold"
            className="text-paper-50 text-base ml-2"
            numberOfLines={1}
          >
            {t('logTitle_restock')}
          </StyledText>
        </Pressable>
        <SecondaryAction
          icon="swap-vertical"
          label={t('adjustStock')}
          onPress={onAdjust}
          disabled={paused}
        />
        <SecondaryAction
          icon="warning-outline"
          label={t('movementFilterDamaged')}
          onPress={onDamaged}
          disabled={paused}
          danger
        />
      </View>
    </View>
  );
});

function SecondaryAction({
  icon,
  label,
  onPress,
  disabled,
  danger = false,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
  disabled: boolean;
  danger?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      className={`flex-1 min-h-[52px] rounded-xl border items-center justify-center px-1 ${
        disabled
          ? 'border-paper-300 bg-paper-200'
          : 'border-ink-200 bg-paper-100 active:opacity-80'
      }`}
    >
      <Ionicons
        name={icon}
        size={18}
        className={
          disabled
            ? 'text-ink-500'
            : danger
              ? 'text-semantic-danger'
              : 'text-cinnamon-500'
        }
      />
      <StyledText
        variant="extrabold"
        className={`text-xs mt-0.5 ${
          disabled ? 'text-ink-500' : danger ? 'text-semantic-danger' : 'text-ink-900'
        }`}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {label}
      </StyledText>
    </Pressable>
  );
}
