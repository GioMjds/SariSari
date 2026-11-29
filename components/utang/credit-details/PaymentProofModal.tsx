import { FontAwesome } from '@expo/vector-icons';
import { File, Paths } from 'expo-file-system';
import { Image, Modal, Pressable, ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { StyledText } from '@/components/elements';
import { ICON_COLOR } from '@/lib/theme';
import { usePaymentProofs } from '@/hooks';

interface PaymentProofModalProps {
  paymentId: number | null;
  onClose: () => void;
}

/** PaymentProofModal - full-width proof images for one payment, opened from the ledger. */
export function PaymentProofModal({
  paymentId,
  onClose,
}: PaymentProofModalProps) {
  const { t } = useTranslation('utang');
  const { data: proofs = [] } = usePaymentProofs(paymentId ?? undefined);

  return (
    <Modal
      visible={paymentId !== null}
      animationType="slide"
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-background">
        <View className="flex-row items-center justify-between px-4 py-3 border-b border-ink-100">
          <StyledText variant="extrabold" className="text-ink-900 text-base">
            {t('detailProofTitle')}
          </StyledText>
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel={t('detailProofClose')}
            hitSlop={8}
            className="w-11 h-11 items-center justify-center"
          >
            <FontAwesome name="times" size={18} color={ICON_COLOR.inkMuted} />
          </Pressable>
        </View>

        <ScrollView contentContainerClassName="p-4 gap-3">
          {proofs.length === 0 ? (
            <StyledText variant="medium" className="text-ink-500 text-sm">
              {t('detailProofEmpty')}
            </StyledText>
          ) : (
            proofs.map((proof) => (
              <Image
                key={proof.id}
                source={{ uri: new File(Paths.document, proof.relativePath).uri }}
                resizeMode="contain"
                accessibilityIgnoresInvertColors
                className="w-full h-96 rounded-xl bg-paper-100"
              />
            ))
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}
