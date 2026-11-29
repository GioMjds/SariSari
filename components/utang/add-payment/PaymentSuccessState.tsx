import { useEffect } from 'react';
import {
  AccessibilityInfo,
  Pressable,
  ScrollView,
  View,
  useWindowDimensions,
} from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import LottieView from 'lottie-react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { format } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { StyledText } from '@/components/elements';
import { MoneyText, ReceiptHero, ReceiptHeroMeta } from '@/components/ui';
import { methodLabel } from '@/components/utang/credit-details/labels';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { formatPesos } from '@/lib/money';
import { ICON_COLOR } from '@/lib/theme';
import PARTIAL_ANIMATION from '@/assets/lottie/payment-partial.json';
import CLEARED_ANIMATION from '@/assets/lottie/payment-cleared.json';
import type { RecordedPayment } from './useAddPaymentForm';

// Keeps the receipt and button at a scannable width on tablets and wide windows.
const COLUMN = { width: '100%', maxWidth: 560, alignSelf: 'center' } as const;

interface PaymentSuccessStateProps {
  payment: RecordedPayment;
  customerName: string;
  bottomInset: number;
  onBack: () => void;
}

export function PaymentSuccessState({
  payment,
  customerName,
  bottomInset,
  onBack,
}: PaymentSuccessStateProps) {
  const { t } = useTranslation('utang');
  const reducedMotion = useReducedMotion();
  const { width, height } = useWindowDimensions();
  const heroSize = width > height ? 96 : 144;
  const title = payment.cleared
    ? t('addPaymentSuccessCleared')
    : t('addPaymentSuccessTitle');

  // Screen readers get the outcome once on arrival; live regions do not fire on mount.
  useEffect(() => {
    AccessibilityInfo.announceForAccessibility(
      `${title}, ${formatPesos(payment.recorded)}`,
    );
  }, [title, payment.recorded]);

  return (
    // Page tone matches ReceiptHero's perforation dots so the cut-outs read as holes.
    <View className="flex-1 bg-paper-200">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingTop: 12, paddingBottom: 24 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={COLUMN}>
          <View className="items-center px-4">
            {/* Plays once and holds the finished pose; reduced motion jumps straight to it */}
            <View
              accessible={false}
              importantForAccessibility="no-hide-descendants"
            >
              <LottieView
                source={payment.cleared ? CLEARED_ANIMATION : PARTIAL_ANIMATION}
                loop={false}
                style={{ width: heroSize, height: heroSize }}
                {...(reducedMotion ? { progress: 1 } : { autoPlay: true })}
              />
            </View>

            <StyledText
              variant="black"
              accessibilityRole="header"
              className="text-ink-900 text-[26px] mt-1 text-center"
            >
              {title}
            </StyledText>
            <StyledText
              variant="medium"
              className="text-ink-500 text-[14px] mt-1"
            >
              {format(payment.recordedAt, 'h:mm a')}
            </StyledText>
          </View>

          <Animated.View
            className="mt-6"
            {...(reducedMotion
              ? {}
              : { entering: FadeInDown.delay(250).duration(280) })}
          >
            <ReceiptHero
              tone="sage"
              headerLabel={t('addPaymentSuccessHeader')}
            >
              <View
                accessible
                accessibilityLabel={`${t('addPaymentAmountLabel')}, ${formatPesos(payment.recorded)}`}
                className="px-5 pt-5"
              >
                <StyledText
                  variant="medium"
                  className="text-ink-500 text-[13px]"
                >
                  {t('addPaymentAmountLabel')}
                </StyledText>
                <MoneyText
                  value={payment.recorded}
                  size="hero"
                  shrinkToFit
                  className="text-ink-900 mt-0.5"
                />
              </View>

              <ReceiptHeroMeta
                caps={false}
                rows={[
                  {
                    label: t('addPaymentNewBalance'),
                    value: formatPesos(payment.remaining),
                  },
                  ...(payment.change > 0
                    ? [
                        {
                          label: t('addPaymentSuccessChange'),
                          value: formatPesos(payment.change),
                        },
                      ]
                    : []),
                  {
                    label: t('addPaymentMethodLabel'),
                    value: methodLabel(t, payment.method),
                  },
                  { label: t('addPaymentSuccessSuki'), value: customerName },
                ]}
              />
            </ReceiptHero>
          </Animated.View>
        </View>
      </ScrollView>

      <View
        className="pt-3 px-4 border-t border-paper-300 bg-paper-50"
        style={{ paddingBottom: Math.max(bottomInset, 16) }}
      >
        <View style={COLUMN}>
          <Pressable
            onPress={onBack}
            accessibilityRole="button"
            accessibilityLabel={t('addPaymentSuccessBackA11y', {
              name: customerName,
            })}
            className="min-h-[56px] rounded-2xl bg-persimmon-600 flex-row items-center justify-center active:bg-persimmon-700"
          >
            <FontAwesome
              name="arrow-left"
              size={14}
              color={ICON_COLOR.paper}
              style={{ marginRight: 8 }}
            />
            <StyledText
              variant="extrabold"
              className="text-paper-50 text-[16px]"
            >
              {t('addPaymentSuccessBack')}
            </StyledText>
          </Pressable>
        </View>
      </View>
    </View>
  );
}
