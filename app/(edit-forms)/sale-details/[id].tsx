import { StyledText } from '@/components/elements';
import {
  SaleDetailsFooter,
  SaleDetailsHeader,
  SaleDetailsHero,
  SaleDetailsItemList,
  SaleDetailsNotFound,
  SaleDetailsSkeleton,
  SaleFixSheet,
  SaleMoreSheet,
  useSaleDetails,
  TICKET_MAX_WIDTH,
} from '@/components/sales';
import { ReceiptHero, ReceiptHeroDivider } from '@/components/ui';
import { withProf } from '@/utils/perf';
import { useLocalSearchParams } from 'expo-router';
import { MotiView } from 'moti';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// Starting guess for the sticky bar until onHeightChange reports its real height.
const ACTION_BAR_HEIGHT = 76;

function SaleDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const d = useSaleDetails(id);
  const { t } = useTranslation('sales');
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const [footerHeight, setFooterHeight] = useState<number | null>(null);
  const { sale } = d;

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <SaleDetailsHeader
        refLabel={d.hasValidId ? d.refLabel : undefined}
        onBack={d.handleBack}
        onMore={sale ? d.openMore : undefined}
      />

      {d.isLoading ? (
        <SaleDetailsSkeleton />
      ) : !sale ? (
        <SaleDetailsNotFound
          isError={d.isError}
          onRetry={d.refetch}
          onBack={d.handleBack}
        />
      ) : (
        <>
          <ScrollView
            className="flex-1"
            contentContainerStyle={{
              paddingTop: 16,
              paddingBottom:
                (footerHeight ?? insets.bottom + ACTION_BAR_HEIGHT) + 24,
            }}
            showsVerticalScrollIndicator={false}
          >
            <MotiView
              className="w-full self-center"
              style={{ maxWidth: TICKET_MAX_WIDTH }}
              from={{ opacity: 0, translateY: reduceMotion ? 0 : 12 }}
              animate={{ opacity: 1, translateY: 0 }}
              transition={{
                type: 'timing',
                duration: reduceMotion ? 120 : 280,
              }}
            >
              <ReceiptHero tone={d.tone}>
                <SaleDetailsHero
                  sale={sale}
                  correction={d.latestCorrection}
                  onOpenCustomer={d.openCustomer}
                />
                <SaleDetailsItemList sale={sale} oldPrices={d.oldPrices} />
                <View className="pt-3 pb-5">
                  <ReceiptHeroDivider />
                  <StyledText
                    variant="regular"
                    className="text-ink-500 text-xs text-center mt-1 px-5"
                    style={{ lineHeight: 18 }}
                  >
                    {t('receiptThanks')}
                  </StyledText>
                </View>
              </ReceiptHero>
            </MotiView>
          </ScrollView>

          <SaleDetailsFooter
            bottomInset={insets.bottom}
            onShare={d.handleShare}
            sharing={d.sharing}
            onFix={d.canFix ? d.openFix : undefined}
            onHeightChange={setFooterHeight}
          />

          <SaleFixSheet
            visible={d.fixOpen}
            onClose={d.closeFix}
            windowOpen={d.windowOpen}
            windowHours={d.windowHours}
            onVoid={() => d.startCorrection('void')}
            onRefund={() => d.startCorrection('refund')}
            onPriceCorrection={d.startPriceCorrection}
          />
          <SaleMoreSheet
            visible={d.moreOpen}
            onClose={d.closeMore}
            onClosed={d.handleMoreClosed}
            refLabel={d.refLabel}
            onCopyRef={d.handleCopyRef}
            canDelete={d.canDelete}
            deleting={d.deleting}
            onDelete={d.queueDelete}
          />
        </>
      )}
    </View>
  );
}

export default withProf(SaleDetails, 'sale-details/[id]');
