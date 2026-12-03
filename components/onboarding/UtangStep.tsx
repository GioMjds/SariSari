import { Pressable, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { StyledText } from '@/components/elements';
import { CustomerAvatar } from '@/components/customers';
import {
  Field,
  INPUT_TEXT_CLASS,
  PLACEHOLDER_COLOR,
  inputClass,
} from '@/components/inventory/products/form';
import { formatPesos } from '@/lib/money';
import type { OnboardingFlowState } from '@/lib/onboardingFlow';
import { balanceOf, cartTotal, seedProductId } from '@/lib/onboardingSandbox';
import { PracticeRow } from './PracticeRow';
import {
  issueField,
  issueParams,
  practiceCustomer,
  type Draft,
  type Issue,
} from './practiceStep';
import { useOnboardingTarget } from './Spotlight';
import { TARGET } from './stageScript';
import { TotalCard } from './TotalCard';
import { BalanceCard, LedgerList } from './UtangCards';

interface UtangStepProps {
  state: OnboardingFlowState;
  draft: Draft;
  issue: Issue | null;
  setDraftField: (field: keyof Draft, value: string) => void;
  tapTile: (productId: number, delta: 1 | -1) => void;
  chooseMethod: (method: 'cash' | 'credit') => void;
  enableReminders: () => void;
  advanceHere: () => void;
  onSubmit: () => void;
}

/**
 * Screen 4 work area: add the suki, ring up the order, choose Utang, confirm,
 * then see the balance, the ledger row and the reminder offer.
 */
export function UtangStep({
  state,
  draft,
  issue,
  setDraftField,
  tapTile,
  chooseMethod,
  enableReminders,
  advanceHere,
  onSubmit,
}: UtangStepProps) {
  const { t } = useTranslation('onboarding');
  const customerField = useOnboardingTarget(TARGET.customerField);
  const phoneField = useOnboardingTarget(TARGET.phoneField);
  const cartRows = useOnboardingTarget(TARGET.cartRows);
  const creditChoice = useOnboardingTarget(TARGET.creditChoice);
  const summary = useOnboardingTarget(TARGET.utangSummary);
  const balance = useOnboardingTarget(TARGET.balance);
  const ledger = useOnboardingTarget(TARGET.ledger);
  const prime = useOnboardingTarget(TARGET.notifPrime);
  const { sandbox, subStep } = state;
  const customer = practiceCustomer(sandbox);
  const bigas = sandbox.products.find((p) => p.id === seedProductId('bigas'));
  const softdrinks = sandbox.products.find(
    (p) => p.id === seedProductId('softdrinks'),
  );
  const items = sandbox.cart.reduce((sum, line) => sum + line.qty, 0);

  const error =
    issue && issueField(issue) === 'customer'
      ? t(`fieldErrors.${issue}`, issueParams(state))
      : undefined;

  switch (subStep) {
    case 'customerName':
      return (
        <View {...customerField}>
          <Field label={t('customerLabel')} required error={error}>
            <View className={inputClass(!!error)}>
              <TextInput
                value={draft.customer}
                onChangeText={(text) => setDraftField('customer', text)}
                onSubmitEditing={onSubmit}
                placeholder={t('customerPlaceholder')}
                placeholderTextColor={PLACEHOLDER_COLOR}
                accessibilityLabel={t('customerLabel')}
                autoCapitalize="words"
                maxLength={60}
                returnKeyType="next"
                className={INPUT_TEXT_CLASS}
              />
            </View>
          </Field>
        </View>
      );
    case 'customerPhone':
      return (
        <View {...phoneField}>
          <Field label={t('phoneLabel')}>
            <View className={inputClass(false)}>
              <TextInput
                value={draft.phone}
                onChangeText={(text) =>
                  setDraftField('phone', text.replace(/[^\d+]/g, ''))
                }
                onSubmitEditing={onSubmit}
                placeholder="09"
                placeholderTextColor={PLACEHOLDER_COLOR}
                accessibilityLabel={t('phoneLabel')}
                keyboardType="phone-pad"
                maxLength={15}
                returnKeyType="done"
                className={INPUT_TEXT_CLASS}
              />
            </View>
          </Field>
        </View>
      );
    case 'cart':
      if (!bigas || !softdrinks) return null;
      return (
        <View className="gap-y-1">
          <View {...cartRows}>
            <PracticeRow product={bigas} sandbox={sandbox} tapTile={tapTile} />
            <PracticeRow
              product={softdrinks}
              sandbox={sandbox}
              tapTile={tapTile}
            />
          </View>
          <TotalCard amount={cartTotal(sandbox)} items={items} />
        </View>
      );
    case 'credit':
      return (
        <View className="gap-y-4">
          <TotalCard amount={cartTotal(sandbox)} items={items} />
          <View {...creditChoice} className="gap-y-3">
            <StyledText variant="semibold" className="text-sm text-ink-700">
              {t('methodLabel')}
            </StyledText>
            <View className="flex-row gap-x-2">
              {(['cash', 'credit'] as const).map((method) => (
                <Pressable
                  key={method}
                  onPress={() => chooseMethod(method)}
                  accessibilityRole="button"
                  accessibilityLabel={t(
                    method === 'cash' ? 'methodCash' : 'methodCredit',
                  )}
                  className="min-h-[44px] flex-1 items-center justify-center rounded-lg border border-paper-400 bg-paper-50 px-3 active:bg-paper-100"
                >
                  <StyledText
                    variant="extrabold"
                    className="text-base text-ink-900"
                  >
                    {t(method === 'cash' ? 'methodCash' : 'methodCredit')}
                  </StyledText>
                </Pressable>
              ))}
            </View>
            {customer ? (
              <View className="flex-row items-center gap-x-3">
                <CustomerAvatar name={customer.name} size={36} />
                <StyledText variant="medium" className="text-sm text-ink-700">
                  {`${t('sukiLabel')}: ${customer.name}`}
                </StyledText>
              </View>
            ) : null}
          </View>
        </View>
      );
    case 'confirm':
      return (
        <View
          {...summary}
          className="gap-y-2 rounded-card border border-dashed border-paper-400 bg-paper-50 p-4"
        >
          <StyledText
            variant="extrabold"
            accessibilityRole="header"
            className="text-base text-ink-900"
          >
            {t('utangSummaryTitle', { customer: customer?.name ?? '' })}
          </StyledText>
          {sandbox.cart.map((line) => {
            const product = sandbox.products.find(
              (p) => p.id === line.productId,
            );
            return (
              <View key={line.productId} className="flex-row justify-between">
                <StyledText
                  variant="regular"
                  className="flex-1 text-sm text-ink-700"
                >
                  {`${line.qty} × ${product?.name ?? ''}`}
                </StyledText>
                <StyledText variant="medium" className="text-sm text-ink-900">
                  {formatPesos((product?.price ?? 0) * line.qty)}
                </StyledText>
              </View>
            );
          })}
          <View className="flex-row justify-between border-t border-dashed border-paper-400 pt-2">
            <StyledText variant="extrabold" className="text-base text-ink-900">
              {t('receiptTotal')}
            </StyledText>
            <StyledText
              variant="extrabold"
              className="text-base text-cinnamon-600"
            >
              {formatPesos(cartTotal(sandbox))}
            </StyledText>
          </View>
        </View>
      );
    case 'balance':
      return customer ? (
        <View {...balance}>
          <BalanceCard
            customer={customer}
            amount={balanceOf(sandbox, customer.id)}
          />
        </View>
      ) : null;
    case 'entry':
      return (
        <View {...ledger}>
          <LedgerList sandbox={sandbox} language={state.language} />
        </View>
      );
    case 'notifPrime':
      return (
        <View
          {...prime}
          className="gap-y-3 rounded-card border border-dashed border-paper-400 bg-paper-50 p-4"
        >
          <StyledText
            variant="extrabold"
            accessibilityRole="header"
            className="text-base text-ink-900"
          >
            {t('reminderTitle')}
          </StyledText>
          <View className="flex-row gap-x-2">
            <Pressable
              onPress={advanceHere}
              accessibilityRole="button"
              accessibilityLabel={t('remindLater')}
              className="min-h-[44px] flex-1 items-center justify-center rounded-lg border border-paper-400 active:bg-paper-100"
            >
              <StyledText
                variant="extrabold"
                className="text-base text-ink-700"
              >
                {t('remindLater')}
              </StyledText>
            </Pressable>
            <Pressable
              onPress={enableReminders}
              accessibilityRole="button"
              accessibilityLabel={t('remindYes')}
              className="min-h-[44px] flex-1 items-center justify-center rounded-lg bg-persimmon-600 active:bg-persimmon-700"
            >
              <StyledText
                variant="extrabold"
                className="text-base text-paper-50"
              >
                {t('remindYes')}
              </StyledText>
            </Pressable>
          </View>
        </View>
      );
    default:
      return null;
  }
}
