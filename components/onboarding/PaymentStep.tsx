import { useEffect, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { StyledText } from '@/components/elements';
import {
  Field,
  INPUT_TEXT_CLASS,
  inputClass,
} from '@/components/inventory/products/form';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import type { OnboardingFlowState } from '@/lib/onboardingFlow';
import { balanceOf } from '@/lib/onboardingSandbox';
import {
  issueField,
  issueParams,
  paymentText,
  practiceCustomer,
  type Draft,
  type Issue,
} from './practiceStep';
import { useOnboardingTarget } from './Spotlight';
import { TARGET } from './stageScript';
import { BalanceCard, LedgerList } from './UtangCards';

const COUNT_MS = 900;

/** Counts a balance from `from` down to `to` once `run` is true; jumps when motion is reduced. */
function useCountDown(from: number, to: number, run: boolean): number {
  const reduced = useReducedMotion();
  const [value, setValue] = useState(run && !reduced ? from : to);
  useEffect(() => {
    if (!run || reduced) {
      setValue(to);
      return;
    }
    const start = Date.now();
    const id = setInterval(() => {
      const t = Math.min(1, (Date.now() - start) / COUNT_MS);
      setValue(Math.round(from + (to - from) * t));
      if (t >= 1) clearInterval(id);
    }, 40);
    return () => clearInterval(id);
  }, [from, to, run, reduced]);
  return value;
}

interface PaymentStepProps {
  state: OnboardingFlowState;
  draft: Draft;
  issue: Issue | null;
  setDraftField: (field: keyof Draft, value: string) => void;
  advanceHere: () => void;
  onSubmit: () => void;
}

/**
 * Screen 5 work area: the suki's balance, the "Tumanggap ng bayad" button, the
 * amount field, and the count down to a cleared balance and the full ledger.
 */
export function PaymentStep({
  state,
  draft,
  issue,
  setDraftField,
  advanceHere,
  onSubmit,
}: PaymentStepProps) {
  const { t } = useTranslation('onboarding');
  const balance = useOnboardingTarget(TARGET.balance);
  const payButton = useOnboardingTarget(TARGET.payButton);
  const amountField = useOnboardingTarget(TARGET.amountField);
  const ledger = useOnboardingTarget(TARGET.ledger);
  const { sandbox, subStep } = state;
  const customer = practiceCustomer(sandbox);
  const owed = customer ? balanceOf(sandbox, customer.id) : 0;
  const last = sandbox.ledger.at(-1);
  const cleared = subStep === 'cleared';
  // The payment that cleared the balance is what it counts down from.
  const shown = useCountDown(
    owed + (last?.kind === 'payment' ? last.amount : 0),
    owed,
    cleared,
  );

  if (!customer) return null;

  if (subStep === 'ledger') {
    return (
      <View {...ledger}>
        <LedgerList sandbox={sandbox} language={state.language} />
      </View>
    );
  }

  const error =
    issue && issueField(issue) === 'amount'
      ? t(`fieldErrors.${issue}`, issueParams(state))
      : undefined;
  const asksAmount = subStep === 'amount' || subStep === 'nextDay';

  return (
    <View className="gap-y-4">
      <View {...balance}>
        <BalanceCard
          customer={customer}
          amount={cleared ? shown : owed}
          paid={cleared && shown === 0}
        />
      </View>
      {subStep === 'payButton' ? (
        <View {...payButton}>
          <Pressable
            onPress={advanceHere}
            accessibilityRole="button"
            accessibilityLabel={t('payButton')}
            className="min-h-[48px] items-center justify-center rounded-lg bg-persimmon-600 px-4 active:bg-persimmon-700"
          >
            <StyledText variant="extrabold" className="text-base text-paper-50">
              {t('payButton')}
            </StyledText>
          </Pressable>
        </View>
      ) : null}
      {asksAmount ? (
        <View {...amountField}>
          <Field label={t('amountLabel')} required error={error}>
            <View className={inputClass(!!error)}>
              <StyledText
                variant="extrabold"
                className="mr-2 text-base text-ink-700"
              >
                ₱
              </StyledText>
              <TextInput
                value={paymentText(state, draft)}
                onChangeText={(text) =>
                  setDraftField('amount', text.replace(/\D/g, ''))
                }
                onSubmitEditing={onSubmit}
                accessibilityLabel={t('amountLabel')}
                keyboardType="number-pad"
                maxLength={6}
                returnKeyType="done"
                className={INPUT_TEXT_CLASS}
              />
            </View>
          </Field>
        </View>
      ) : null}
    </View>
  );
}
