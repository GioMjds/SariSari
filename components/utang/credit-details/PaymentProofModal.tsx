import { useEffect, useState } from 'react';
import { FontAwesome } from '@expo/vector-icons';
import { File, Paths } from 'expo-file-system';
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { StyledText } from '@/components/elements';
import { ICON_COLOR } from '@/lib/theme';
import { usePaymentProofs } from '@/hooks';

interface PaymentProofModalProps {
  paymentId: number | null;
  onClose: () => void;
}

/** Full-width proof image that keeps its own aspect ratio. */
function ProofImage({ uri, label }: { uri: string; label: string }) {
  const [ratio, setRatio] = useState(3 / 4);

  useEffect(() => {
    Image.getSize(
      uri,
      (w, h) => h > 0 && setRatio(w / h),
      () => {},
    );
  }, [uri]);

  return (
    <Image
      source={{ uri }}
      resizeMode="contain"
      accessibilityLabel={label}
      accessibilityIgnoresInvertColors
      style={{ width: '100%', aspectRatio: ratio, borderRadius: 12 }}
    />
  );
}

/** PaymentProofModal - full-width proof images for one payment, opened from the ledger. */
export function PaymentProofModal({
  paymentId,
  onClose,
}: PaymentProofModalProps) {
  const { t } = useTranslation('utang');
  const insets = useSafeAreaInsets();
  const { data: proofs = [], isLoading } = usePaymentProofs(
    paymentId ?? undefined,
  );

  return (
    <Modal
      visible={paymentId !== null}
      animationType="slide"
      onRequestClose={onClose}
    >
      <View
        className="flex-1 bg-background"
        style={{ paddingTop: Math.max(insets.top, 24) }}
      >
        <View className="flex-row items-center justify-between pl-4 pr-2 pb-2 border-b border-ink-100">
          <StyledText variant="extrabold" className="text-ink-900 text-lg">
            {t('detailProofTitle')}
          </StyledText>
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel={t('detailProofClose')}
            className="w-12 h-12 items-center justify-center"
          >
            <FontAwesome name="times" size={20} color={ICON_COLOR.inkMuted} />
          </Pressable>
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            padding: 16,
            gap: 16,
            paddingBottom: Math.max(insets.bottom, 16) + 16,
          }}
        >
          {isLoading ? (
            <ActivityIndicator color={ICON_COLOR.inkMuted} />
          ) : proofs.length === 0 ? (
            <StyledText variant="medium" className="text-ink-500 text-sm">
              {t('detailProofEmpty')}
            </StyledText>
          ) : (
            proofs.map((proof, i) => (
              <ProofImage
                key={proof.id}
                uri={new File(Paths.document, proof.relativePath).uri}
                label={`${t('detailProofTitle')} ${i + 1}`}
              />
            ))
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}
