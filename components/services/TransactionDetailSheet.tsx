import { StyledText } from '@/components/elements';
import { Sheet } from '@/components/ui';
import { formatPesos } from '@/lib/money';
import type { DigitalTransaction } from '@/types/digitalServices.types';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Image } from 'expo-image';
import { Pressable, ScrollView, View } from 'react-native';
import { ProofViewer } from './ProofViewer';
import { ProviderLogo } from './ProviderLogo';
import {
  expectsProof,
  formatTime,
  proofUri,
  TYPE_LABEL_KEY,
} from './eServicesFormat';

interface TransactionDetailSheetProps {
  item: DigitalTransaction | null;
  onClose: () => void;
  onVoid: (item: DigitalTransaction) => void;
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row justify-between py-2 border-b border-dashed border-paper-300">
      <StyledText variant="regular" className="text-sm text-ink-600">
        {label}
      </StyledText>
      <StyledText
        variant="semibold"
        className="text-sm text-ink-900 flex-1 text-right ml-4"
      >
        {value}
      </StyledText>
    </View>
  );
}

export function TransactionDetailSheet({
  item,
  onClose,
  onVoid,
}: TransactionDetailSheetProps) {
  const { t } = useTranslation('eServices');
  // Keep the last record so the content does not vanish during the slide-out.
  const last = useRef<DigitalTransaction | null>(null);
  if (item) last.current = item;
  const shown = item ?? last.current;
  const [zoomUri, setZoomUri] = useState<string | null>(null);
  const none = t('detailNone');
  const uri = shown ? proofUri(shown) : null;

  return (
    <Sheet visible={item !== null} onClose={onClose} title={t('detailTitle')}>
      {shown ? (
        <ScrollView showsVerticalScrollIndicator={false}>
          {uri ? (
            <Pressable
              onPress={() => setZoomUri(uri)}
              accessibilityRole="imagebutton"
              accessibilityLabel={t('proofImageLabel')}
              accessibilityHint={t('proofZoomHint')}
            >
              <Image
                source={{ uri }}
                contentFit="contain"
                className="w-full rounded-xl bg-paper-100"
                style={{ height: 320 }}
              />
              <StyledText
                variant="medium"
                className="text-xs text-ink-600 text-center mt-1"
              >
                {t('proofZoomHint')}
              </StyledText>
            </Pressable>
          ) : expectsProof(shown.transactionType) ? (
            <View className="rounded-xl border border-dashed border-semantic-danger bg-semantic-danger-50 p-4">
              <StyledText variant="medium" className="text-semantic-danger">
                {t('proofImageMissing')}
              </StyledText>
            </View>
          ) : null}

          <View className="mt-3">
            <DetailRow
              label={t('detailAmount')}
              value={`${t(TYPE_LABEL_KEY[shown.transactionType])} ${formatPesos(shown.principalAmount)}`}
            />
            <DetailRow
              label={t('detailPhone')}
              value={shown.customerPhone ?? none}
            />
            <View className="flex-row items-center justify-between py-2 border-b border-dashed border-paper-300">
              <StyledText variant="regular" className="text-sm text-ink-600">
                {t('detailWallet')}
              </StyledText>
              <View className="flex-row items-center gap-2">
                <StyledText variant="semibold" className="text-sm text-ink-900">
                  {shown.walletName}
                </StyledText>
                <ProviderLogo id={shown.walletProvider} />
              </View>
            </View>
            {shown.network ? (
              <View className="flex-row items-center justify-between py-2 border-b border-dashed border-paper-300">
                <StyledText variant="regular" className="text-sm text-ink-600">
                  {t('detailNetwork')}
                </StyledText>
                <ProviderLogo id={shown.network} fallback="mobile" />
              </View>
            ) : null}
            <DetailRow
              label={t('detailFee')}
              value={formatPesos(shown.serviceFee)}
            />
            <DetailRow
              label={t('detailReference')}
              value={shown.referenceNumber ?? none}
            />
            <DetailRow label={t('detailNote')} value={shown.note ?? none} />
            <DetailRow
              label={t('detailTime')}
              value={formatTime(shown.createdAt)}
            />
            {shown.voidedAt ? (
              <DetailRow
                label={t('detailVoidedAt')}
                value={formatTime(shown.voidedAt)}
              />
            ) : null}
          </View>

          {shown.voidedAt ? null : (
            <Pressable
              onPress={() => onVoid(shown)}
              accessibilityRole="button"
              style={{ minHeight: 48 }}
              className="mt-4 items-center justify-center rounded-xl border border-semantic-danger active:opacity-70"
            >
              <StyledText variant="extrabold" className="text-semantic-danger">
                {t('voidAction')}
              </StyledText>
            </Pressable>
          )}
        </ScrollView>
      ) : null}
      <ProofViewer uri={zoomUri} onClose={() => setZoomUri(null)} />
    </Sheet>
  );
}
