import { StyledText } from '@/components/elements';
import { formatPesos } from '@/lib/money';
import type { DigitalWallet } from '@/types/digitalServices.types';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, View } from 'react-native';

interface WalletChipsProps {
  wallets: DigitalWallet[];
  onAdd: () => void;
}

export function WalletChips({ wallets, onAdd }: WalletChipsProps) {
  const { t } = useTranslation('eServices');

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}
    >
      {wallets.map((wallet) => (
        <View
          key={wallet.id}
          className="bg-paper-50 border border-paper-300 rounded-xl px-3 justify-center"
          style={{ minHeight: 48 }}
        >
          <StyledText variant="regular" className="text-xs text-ink-600">
            {wallet.name}
          </StyledText>
          <StyledText variant="extrabold" className="text-base text-ink-900">
            {formatPesos(wallet.currentBalance)}
          </StyledText>
        </View>
      ))}
      <Pressable
        onPress={onAdd}
        accessibilityRole="button"
        accessibilityLabel={t('walletAdd')}
        style={{ minHeight: 48 }}
        className="rounded-xl border border-dashed border-ink-300 px-4 justify-center active:opacity-70"
      >
        <StyledText variant="semibold" className="text-persimmon-700">
          {t('walletAddChip')}
        </StyledText>
      </Pressable>
    </ScrollView>
  );
}
