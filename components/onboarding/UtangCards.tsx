import { View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { StyledText } from '@/components/elements';
import { CustomerAvatar } from '@/components/customers';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { formatPesos } from '@/lib/money';
import type { Sandbox, SandboxCustomer } from '@/lib/onboardingSandbox';

interface BalanceCardProps {
  customer: SandboxCustomer;
  /** Pesos shown; the payment screen passes a counting value. */
  amount: number;
  paid?: boolean;
}

/** The suki's name and what they owe; turns sage with "Bayad na" at zero. */
export function BalanceCard({
  customer,
  amount,
  paid = false,
}: BalanceCardProps) {
  const { t } = useTranslation('onboarding');
  return (
    <View
      accessible
      accessibilityLabel={`${customer.name}, ${t('balanceLabel')} ${formatPesos(amount)}${paid ? `, ${t('paidBadge')}` : ''}`}
      className="flex-row items-center gap-x-3 rounded-card border border-dashed border-paper-400 bg-paper-50 p-4"
    >
      <CustomerAvatar name={customer.name} size={48} />
      <View className="flex-1">
        <StyledText variant="extrabold" className="text-base text-ink-900">
          {customer.name}
        </StyledText>
        <StyledText variant="regular" className="text-xs text-ink-500">
          {t('balanceLabel')}
        </StyledText>
      </View>
      <View className="items-end">
        <StyledText
          variant="extrabold"
          className={`text-xl ${paid ? 'text-sage-500' : 'text-cinnamon-600'}`}
          style={{ fontVariant: ['tabular-nums'] }}
        >
          {formatPesos(amount)}
        </StyledText>
        {paid ? (
          <StyledText variant="extrabold" className="text-sm text-sage-500">
            {t('paidBadge')}
          </StyledText>
        ) : null}
      </View>
    </View>
  );
}

interface LedgerListProps {
  sandbox: Sandbox;
  language: string;
}

/** The append-only list: one row per entry, newest last, never edited. */
export function LedgerList({ sandbox, language }: LedgerListProps) {
  const { t } = useTranslation('onboarding');
  const reduced = useReducedMotion();
  return (
    <Animated.View
      {...(reduced ? {} : { entering: FadeInDown.duration(300) })}
      className="gap-y-2 rounded-card border border-dashed border-paper-400 bg-paper-50 p-4"
    >
      <StyledText
        variant="extrabold"
        accessibilityRole="header"
        className="text-base text-ink-900"
      >
        {t('ledgerTitle')}
      </StyledText>
      {sandbox.ledger.map((entry) => {
        const sale = sandbox.sales.find((s) => s.id === entry.saleId);
        const what =
          entry.kind === 'credit' && sale
            ? sale.lines.map((l) => `${l.qty} ${l.name}`).join(', ')
            : t('ledgerPayment');
        const date = new Date(entry.at).toLocaleDateString(language, {
          month: 'short',
          day: 'numeric',
        });
        const credit = entry.kind === 'credit';
        return (
          <View
            key={entry.id}
            accessible
            className="flex-row items-center justify-between gap-x-3 border-t border-dashed border-paper-400 pt-2"
          >
            <View className="flex-1">
              <StyledText
                variant="medium"
                className="text-sm text-ink-900"
                numberOfLines={2}
              >
                {what}
              </StyledText>
              <StyledText variant="regular" className="text-xs text-ink-500">
                {`${date} · ${credit ? t('ledgerCredit') : t('ledgerPayment')}`}
              </StyledText>
            </View>
            <StyledText
              variant="extrabold"
              className={`text-base ${credit ? 'text-cinnamon-600' : 'text-sage-500'}`}
            >
              {`${credit ? '+' : '-'}${formatPesos(entry.amount)}`}
            </StyledText>
          </View>
        );
      })}
    </Animated.View>
  );
}
