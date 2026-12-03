import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  FadeInDown,
  SlideInDown,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { StyledText } from '@/components/elements';
import { ProductRow } from '@/components/sales/pos';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { formatPesos } from '@/lib/money';
import type { OnboardingFlowState } from '@/lib/onboardingFlow';
import {
  cartQty,
  cartTotal,
  seedProductId,
  type SandboxProduct,
} from '@/lib/onboardingSandbox';
import { toCartLine, toProduct } from './practiceAdapters';
import { ownerProduct } from './practiceStep';
import { useOnboardingTarget } from './Spotlight';
import { TARGET } from './stageScript';

interface SaleStepProps {
  state: OnboardingFlowState;
  tapTile: (productId: number, delta: 1 | -1) => void;
}

const noop = () => {};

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

  const row = (p: SandboxProduct) => (
    <View className="-mx-4">
      <ProductRow
        variant="list"
        product={toProduct(p)}
        {...(cartQty(sandbox.cart, p.id) > 0
          ? { cartLine: toCartLine(p, cartQty(sandbox.cart, p.id)) }
          : {})}
        onAdd={() => tapTile(p.id, 1)}
        onUpdateQuantity={(_id, delta) => tapTile(p.id, delta > 0 ? 1 : -1)}
        onToggleFavorite={noop}
      />
    </View>
  );

  return (
    <View className="gap-y-1">
      <View {...tileOwner}>{row(owner)}</View>
      <View {...tileSoftdrinks}>{row(softdrinks)}</View>
      <View {...total}>
        <TotalCard
          amount={cartTotal(sandbox)}
          items={sandbox.cart.reduce((sum, line) => sum + line.qty, 0)}
        />
      </View>
    </View>
  );
}

/** The cinnamon total; it bumps each time the amount changes. */
function TotalCard({ amount, items }: { amount: number; items: number }) {
  const { t } = useTranslation('onboarding');
  const reduced = useReducedMotion();
  const bump = useSharedValue(1);
  useEffect(() => {
    if (reduced || amount === 0) return;
    bump.value = withSequence(
      withTiming(1.08, { duration: 120 }),
      withTiming(1, { duration: 160 }),
    );
  }, [amount, reduced, bump]);
  const style = useAnimatedStyle(() => ({
    transform: [{ scale: bump.value }],
  }));

  return (
    <View
      accessible
      accessibilityLabel={t('totalA11y', {
        total: formatPesos(amount),
        count: items,
      })}
      className="flex-row items-center justify-between rounded-card bg-cinnamon-500 px-4 py-3"
    >
      <StyledText variant="medium" className="text-sm text-paper-50">
        {t('totalLabel', { count: items })}
      </StyledText>
      <Animated.View style={style}>
        <StyledText
          variant="extrabold"
          className="text-2xl text-paper-50"
          style={{ fontVariant: ['tabular-nums'] }}
        >
          {formatPesos(amount)}
        </StyledText>
      </Animated.View>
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
