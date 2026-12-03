import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { StyledText } from '@/components/elements';
import { QuantityStepper } from '@/components/inventory/modals';
import { Field } from '@/components/inventory/products/form';
import { PRACTICE_RESTOCK_QTY } from '@/constants';
import { formatPesos } from '@/lib/money';
import type { OnboardingFlowState } from '@/lib/onboardingFlow';
import type { SandboxProduct } from '@/lib/onboardingSandbox';
import { ONBOARDING_COLORS } from './palette';
import {
  issueField,
  ownerProduct,
  restockQtyText,
  type Draft,
  type Issue,
} from './practiceStep';
import { useOnboardingTarget } from './Spotlight';
import { TARGET } from './stageScript';
import { useCountTo } from './useCountTo';

interface RestockStepProps {
  state: OnboardingFlowState;
  draft: Draft;
  issue: Issue | null;
  setDraftField: (field: keyof Draft, value: string) => void;
  advanceHere: () => void;
}

interface ProductCardProps {
  product: SandboxProduct;
  /** Stock shown on the card; the done sub-step passes a counting value. */
  stock: number;
  /** Makes the card a button that opens the product. */
  onOpen?: () => void;
}

/** The practice product as the product list shows it: name, price and stock. */
function ProductCard({ product, stock, onOpen }: ProductCardProps) {
  const { t } = useTranslation('onboarding');
  const body = (
    <>
      <StyledText variant="extrabold" className="text-base text-ink-900">
        {product.name}
      </StyledText>
      <StyledText
        variant="medium"
        className="mt-1 text-sm text-ink-700"
        style={{ fontVariant: ['tabular-nums'] }}
      >
        {t('savedCard', { price: formatPesos(product.price), stock })}
      </StyledText>
    </>
  );
  const frame =
    'rounded-card border border-dashed border-paper-400 bg-paper-50 p-4';
  if (!onOpen) return <View className={frame}>{body}</View>;
  return (
    <Pressable
      onPress={onOpen}
      accessibilityRole="button"
      accessibilityLabel={product.name}
      accessibilityHint={t('restockCardHint')}
      className={`min-h-[48px] ${frame} active:bg-paper-100`}
    >
      {body}
    </Pressable>
  );
}

/**
 * Screen 6 work area: the market purchase, the product card, the real
 * "Magdagdag ng stock" button, the quantity field, and the stock history.
 */
export function RestockStep({
  state,
  draft,
  issue,
  setDraftField,
  advanceHere,
}: RestockStepProps) {
  const { t } = useTranslation('onboarding');
  const { t: tInventory } = useTranslation('inventory');
  const card = useOnboardingTarget(TARGET.productCard);
  const button = useOnboardingTarget(TARGET.restockButton);
  const qtyField = useOnboardingTarget(TARGET.qtyField);
  const { sandbox, subStep } = state;
  const product = ownerProduct(sandbox);
  const last = sandbox.restocks.at(-1);
  const done = subStep === 'done';
  // The stock counts up from what it was before the restock.
  const shown = useCountTo(
    (product?.stock ?? 0) - (last?.qty ?? 0),
    product?.stock ?? 0,
    done,
  );

  if (!product || subStep === 'story') return null;

  if (subStep === 'bought') {
    return (
      <View className="rounded-card border border-dashed border-paper-400 bg-paper-50 p-4">
        <StyledText variant="extrabold" className="text-base text-ink-900">
          {t('marketCard', { qty: PRACTICE_RESTOCK_QTY, product: product.name })}
        </StyledText>
      </View>
    );
  }

  const showHistory = done || subStep === 'lowStockHint';
  const qtyError =
    issue && issueField(issue) === 'qty' ? t(`fieldErrors.${issue}`) : undefined;

  return (
    <View className="gap-y-4">
      <View {...card}>
        <ProductCard
          product={product}
          stock={done ? shown : product.stock}
          {...(subStep === 'productCard' ? { onOpen: advanceHere } : {})}
        />
      </View>
      {subStep === 'restockButton' ? (
        <View {...button}>
          <Pressable
            onPress={advanceHere}
            accessibilityRole="button"
            accessibilityLabel={tInventory('logTitle_restock')}
            className="mt-2 min-h-[48px] flex-row items-center justify-center rounded-lg bg-persimmon-600 px-4 active:bg-persimmon-700"
          >
            <Ionicons
              name="add-circle"
              size={20}
              color={ONBOARDING_COLORS.onAction}
            />
            <StyledText
              variant="extrabold"
              className="ml-2 text-base text-paper-50"
            >
              {tInventory('logTitle_restock')}
            </StyledText>
          </Pressable>
        </View>
      ) : null}
      {subStep === 'quantity' ? (
        <View className="gap-y-2">
          <View {...qtyField}>
            <Field label={t('restockQtyLabel')} required error={qtyError}>
              <QuantityStepper
                value={Number(restockQtyText(draft)) || 0}
                onChange={(next) => setDraftField('qty', String(next))}
                min={0}
              />
            </Field>
          </View>
          <StyledText variant="regular" className="text-xs text-ink-500">
            {t('restockOptionalHint')}
          </StyledText>
        </View>
      ) : null}
      {showHistory && last ? (
        <View
          accessible
          accessibilityLabel={`${t('stockHistoryTitle')}: ${tInventory('movementType_restock')} +${last.qty}`}
          className="rounded-card border border-dashed border-paper-400 bg-paper-50 p-4"
        >
          <StyledText variant="semibold" className="mb-1 text-sm text-ink-700">
            {t('stockHistoryTitle')}
          </StyledText>
          <View className="flex-row items-center justify-between">
            <StyledText variant="medium" className="text-sm text-ink-900">
              {tInventory('movementType_restock')}
            </StyledText>
            <StyledText variant="extrabold" className="text-sm text-sage-500">
              {`+${last.qty}`}
            </StyledText>
          </View>
        </View>
      ) : null}
    </View>
  );
}
