import { StyledText } from '@/components/elements';
import { formatPesos } from '@/lib/money';
import { ICON_COLOR } from '@/lib/theme';
import type { DigitalTransaction } from '@/types/digitalServices.types';
import { FontAwesome } from '@expo/vector-icons';
import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { Image } from 'expo-image';
import { Pressable, View } from 'react-native';
import { ProviderLogo } from './ProviderLogo';
import {
  expectsProof,
  formatTime,
  proofUri,
  signedPesos,
  TYPE_LABEL_KEY,
} from './eServicesFormat';

interface TransactionCardProps {
  item: DigitalTransaction;
  onPress: (item: DigitalTransaction) => void;
}

export const TransactionCard = memo(function TransactionCard({
  item,
  onPress,
}: TransactionCardProps) {
  const { t } = useTranslation('eServices');
  const voided = item.voidedAt !== null;
  const uri = proofUri(item);
  const typeLabel = t(TYPE_LABEL_KEY[item.transactionType]);
  const phone = item.customerPhone ?? typeLabel;

  return (
    <Pressable
      onPress={() => onPress(item)}
      accessibilityRole="button"
      accessibilityLabel={t('cardLabel', {
        type: typeLabel,
        amount: formatPesos(item.principalAmount),
        phone,
      })}
      accessibilityHint={t('cardHint')}
      className="flex-row items-center bg-paper-50 border border-paper-300 rounded-2xl p-3 mb-3 active:opacity-70"
      style={{ minHeight: 76 }}
    >
      <View className="w-14 h-14 rounded-xl overflow-hidden border border-paper-300 bg-paper-100 items-center justify-center mr-3">
        {uri ? (
          <Image
            source={{ uri }}
            contentFit="cover"
            recyclingKey={String(item.id)}
            style={{ width: '100%', height: '100%' }}
          />
        ) : (
          <FontAwesome name="image" size={18} color={ICON_COLOR.inkMuted} />
        )}
      </View>

      <View className="flex-1 mr-3">
        <StyledText
          variant="semibold"
          className={`text-base ${voided ? 'text-ink-500 line-through' : 'text-ink-900'}`}
        >
          {phone}
        </StyledText>
        <View className="flex-row items-center gap-1.5 my-0.5">
          <ProviderLogo id={item.walletProvider} />
          {item.network ? <ProviderLogo id={item.network} fallback="mobile" /> : null}
        </View>
        <StyledText variant="regular" className="text-xs text-ink-600">
          {typeLabel} · {item.walletName}
        </StyledText>
        <StyledText variant="regular" className="text-xs text-ink-600">
          {formatTime(item.createdAt)}
          {voided ? ` · ${t('voided')}` : ''}
        </StyledText>
      </View>

      <View className="items-end">
        <StyledText
          variant="extrabold"
          className={`text-base ${voided ? 'text-ink-500 line-through' : 'text-ink-900'}`}
        >
          {formatPesos(item.principalAmount)}
        </StyledText>
        <StyledText variant="regular" className="text-xs text-ink-600">
          {item.serviceFee > 0
            ? t('feeShort', { amount: formatPesos(item.serviceFee) })
            : signedPesos(item.walletDelta)}
        </StyledText>
        {expectsProof(item.transactionType) ? (
          <View
            className={`mt-1 px-2 py-0.5 rounded-pill border ${
              uri
                ? 'border-semantic-success bg-paper-50'
                : 'border-semantic-danger bg-semantic-danger-50'
            }`}
          >
            <StyledText
              variant="semibold"
              className={`text-xs ${uri ? 'text-semantic-success' : 'text-semantic-danger'}`}
            >
              {uri ? t('proofAttached') : t('proofMissing')}
            </StyledText>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
});
