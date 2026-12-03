import { View } from 'react-native';
import Animated, {
  FadeInDown,
  SlideInDown,
} from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { StyledText } from '@/components/elements';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { formatPesos } from '@/lib/money';
import type { OnboardingFlowState } from '@/lib/onboardingFlow';
import {
  cartTotal,
  seedProductId,
} from '@/lib/onboardingSandbox';
import { PracticeRow } from './PracticeRow';
import { ownerProduct } from './practiceStep';
import { TotalCard } from './TotalCard';
import { useOnboardingTarget } from './Spotlight';
import { TARGET } from './stageScript';

interface SaleStepProps {
  state: OnboardingFlowState;
  tapTile: (productId: number, delta: 1 | -1) => void;
}

/**
 * Screen 3 work area: Mang Ben's order, the real POS rows fed from the
 * sandbox, the cinnamon total, and the receipt once the sale is recorded.
 */
export function SaleStep({ state, tapTile }: SaleStepProps) {
  const { t } = useTranslation('onboarding');
  const tileOwner = useOnboardingTarget(TARGET.tileOwner);
  const tileSoftdrinks = useOnboardingTarget(TARGET.tileSoftdrinks);
  const total = useOnboardingTarget(TARGET.total);
  const receipt = useOnboardingTarget(TARGET.receipt);
  const { sandbox, subStep } = state;
  const owner = ownerProduct(sandbox);
  const softdrinks = sandbox.products.find(
    (p) => p.id === seedProductId('softdrinks'),
  );
  if (!owner || !softdrinks) return null;

  if (subStep === 'scenario') {
    return (
      <View className="rounded-card border border-dashed border-paper-400 bg-paper-50 p-4">
        <StyledText variant="medium" className="text-base text-ink-900">
          {t('scenarioCard', {
            product: owner.name,
            softdrinks: softdrinks.name,
          })}
        </StyledText>
      </View>
    );
  }

  if (subStep === 'done' || subStep === 'receipt') {
    return <Receipt state={state} target={receipt} />;
  }

  return (
    <View className="gap-y-1">
      <View {...tileOwner}>
        <PracticeRow product={owner} sandbox={sandbox} tapTile={tapTile} />
      </View>
      <View {...tileSoftdrinks}>
        <PracticeRow product={softdrinks} sandbox={sandbox} tapTile={tapTile} />
      </View>
      <View {...total}>
        <TotalCard
          amount={cartTotal(sandbox)}
          items={sandbox.cart.reduce((sum, line) => sum + line.qty, 0)}
        />
      </View>
    </View>
  );
}

/** The recorded sale: its lines, the total, and what the sale did to the owner's stock. */
function Receipt({
  state,
  target,
}: {
  state: OnboardingFlowState;
  target: ReturnType<typeof useOnboardingTarget>;
}) {
  const { t } = useTranslation('onboarding');
  const reduced = useReducedMotion();
  const { sandbox } = state;
  const sale = sandbox.sales[sandbox.sales.length - 1];
  const owner = ownerProduct(sandbox);
  if (!sale) return null;
  const sold = owner
    ? (sale.lines.find((l) => l.productId === owner.id)?.qty ?? 0)
    : 0;

  return (
    <View {...target}>
      <Animated.View
        {...(reduced ? {} : { entering: SlideInDown.duration(320) })}
        className="gap-y-2 rounded-card border border-dashed border-paper-400 bg-paper-50 p-4"
      >
        <StyledText
          variant="extrabold"
          accessibilityRole="header"
          className="text-base text-ink-900"
        >
          {t('receiptTitle')}
        </StyledText>
        {sale.lines.map((line) => (
          <View key={line.productId} className="flex-row justify-between">
            <StyledText
              variant="regular"
              className="flex-1 text-sm text-ink-700"
            >
              {`${line.qty} × ${line.name}`}
            </StyledText>
            <StyledText variant="medium" className="text-sm text-ink-900">
              {formatPesos(line.price * line.qty)}
            </StyledText>
          </View>
        ))}
        <View className="flex-row justify-between border-t border-dashed border-paper-400 pt-2">
          <StyledText variant="extrabold" className="text-base text-ink-900">
            {t('receiptTotal')}
          </StyledText>
          <StyledText
            variant="extrabold"
            className="text-base text-cinnamon-600"
          >
            {formatPesos(sale.total)}
          </StyledText>
        </View>
        {owner ? (
          <Animated.View
            {...(reduced
              ? {}
              : { entering: FadeInDown.delay(250).duration(300) })}
          >
            <StyledText variant="medium" className="text-sm text-sage-700">
              {t('stockChange', {
                name: owner.name,
                from: owner.stock + sold,
                to: owner.stock,
              })}
            </StyledText>
          </Animated.View>
        ) : null}
      </Animated.View>
    </View>
  );
}
