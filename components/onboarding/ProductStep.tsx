import { Pressable, ScrollView, TextInput, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { StyledText } from '@/components/elements';
import { QuantityStepper } from '@/components/inventory/modals';
import {
  Field,
  INPUT_TEXT_CLASS,
  PLACEHOLDER_COLOR,
  inputClass,
} from '@/components/inventory/products/form';
import { PRACTICE_SAMPLE_PRODUCTS } from '@/constants';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { formatPesos } from '@/lib/money';
import type { OnboardingFlowState } from '@/lib/onboardingFlow';
import {
  issueField,
  issueParams,
  ownerProduct,
  type Draft,
  type Issue,
} from './practiceStep';
import { useOnboardingTarget } from './Spotlight';
import { TARGET } from './stageScript';

interface ProductStepProps {
  state: OnboardingFlowState;
  draft: Draft;
  issue: Issue | null;
  setDraftField: (field: keyof Draft, value: string) => void;
  pickSample: (key: (typeof PRACTICE_SAMPLE_PRODUCTS)[number]['key']) => void;
  onSubmit: () => void;
}

/**
 * Screen 2 work area: ready-made samples, then a slim product form (name,
 * price, stock) built from the production form primitives, then the saved card.
 */
export function ProductStep({
  state,
  draft,
  issue,
  setDraftField,
  pickSample,
  onSubmit,
}: ProductStepProps) {
  const { t } = useTranslation('onboarding');
  const reduced = useReducedMotion();
  const samples = useOnboardingTarget(TARGET.samples);
  const nameField = useOnboardingTarget(TARGET.nameField);
  const priceField = useOnboardingTarget(TARGET.priceField);
  const stockField = useOnboardingTarget(TARGET.stockField);

  if (state.subStep === 'intro') return null;

  if (state.subStep === 'saved') {
    const product = ownerProduct(state.sandbox);
    if (!product) return null;
    return (
      <Animated.View
        {...(reduced ? {} : { entering: FadeInDown.duration(300) })}
        className="rounded-card border border-dashed border-paper-400 bg-paper-50 p-4"
      >
        <StyledText variant="extrabold" className="text-base text-ink-900">
          {product.name}
        </StyledText>
        <StyledText variant="medium" className="mt-1 text-sm text-ink-700">
          {t('savedCard', {
            price: formatPesos(product.price),
            stock: product.stock,
          })}
        </StyledText>
      </Animated.View>
    );
  }

  const errorOf = (field: keyof Draft) =>
    issue && issueField(issue) === field
      ? t(`fieldErrors.${issue}`, issueParams(state))
      : undefined;
  const stock = Number(draft.stock) || 0;

  return (
    <View className="gap-y-4">
      <View {...samples}>
        <StyledText variant="semibold" className="mb-1.5 text-sm text-ink-700">
          {t('samplesTitle')}
        </StyledText>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View className="flex-row gap-x-3">
            {PRACTICE_SAMPLE_PRODUCTS.map((sample) => {
              const name = t(`samples.${sample.key}`);
              return (
                <Pressable
                  key={sample.key}
                  onPress={() => pickSample(sample.key)}
                  accessibilityRole="button"
                  accessibilityLabel={name}
                  accessibilityHint={t('sampleHint', {
                    price: formatPesos(sample.price),
                    stock: sample.stock,
                  })}
                  className="min-h-[48px] justify-center rounded-lg border border-dashed border-paper-400 bg-paper-50 px-3 py-2 active:bg-paper-100"
                >
                  <StyledText
                    variant="extrabold"
                    className="text-sm text-ink-900"
                  >
                    {name}
                  </StyledText>
                  <StyledText
                    variant="regular"
                    className="text-xs text-ink-500"
                  >
                    {t('sampleMeta', { price: formatPesos(sample.price), stock: sample.stock })}
                  </StyledText>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>
      </View>

      <View {...nameField}>
        <Field label={t('productNameLabel')} required error={errorOf('name')}>
          <View className={inputClass(!!errorOf('name'))}>
            <TextInput
              value={draft.name}
              onChangeText={(text) => setDraftField('name', text)}
              onSubmitEditing={onSubmit}
              placeholder={t('productNamePlaceholder')}
              placeholderTextColor={PLACEHOLDER_COLOR}
              accessibilityLabel={t('productNameLabel')}
              autoCapitalize="words"
              maxLength={60}
              returnKeyType="done"
              className={INPUT_TEXT_CLASS}
            />
          </View>
        </Field>
      </View>

      <View {...priceField}>
        <Field label={t('productPriceLabel')} required error={errorOf('price')}>
          <View className={inputClass(!!errorOf('price'))}>
            <StyledText
              variant="extrabold"
              className="mr-2 text-base text-ink-700"
            >
              ₱
            </StyledText>
            <TextInput
              value={draft.price}
              onChangeText={(text) =>
                setDraftField('price', text.replace(/\D/g, ''))
              }
              onSubmitEditing={onSubmit}
              placeholder="0"
              placeholderTextColor={PLACEHOLDER_COLOR}
              accessibilityLabel={t('productPriceLabel')}
              keyboardType="number-pad"
              maxLength={6}
              returnKeyType="done"
              className={INPUT_TEXT_CLASS}
            />
          </View>
        </Field>
      </View>

      <View {...stockField}>
        <Field label={t('productStockLabel')} required error={errorOf('stock')}>
          <QuantityStepper
            value={stock}
            onChange={(next) => setDraftField('stock', String(next))}
            min={0}
          />
        </Field>
      </View>
    </View>
  );
}
