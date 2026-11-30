import { View } from 'react-native';
import { StyledText } from '@/components/elements';

interface ProductMetaCardProps {
  /** ISO timestamp from the DB. */
  createdAt: string;
  /** ISO timestamp from the DB. */
  updatedAt: string;
}

/**
 * ProductMetaCard — read-only metadata ribbon that surfaces
 * created_at / updated_at. Replaces the blue info banner from
 * the original screen with a parchment card that matches the
 * rest of the form.
 */
export function ProductMetaCard({
  createdAt,
  updatedAt,
}: ProductMetaCardProps) {
  const formatDate = (iso: string) => {
    const d = new Date(iso);
    return Number.isFinite(d.getTime()) ? d.toLocaleDateString() : '—';
  };

  return (
    <View className="mt-4 px-1 flex-row">
      <View className="flex-1">
        <StyledText variant="medium" className="text-ink-500 text-xs">
          Created
        </StyledText>
        <StyledText variant="semibold" className="text-ink-700 text-sm mt-0.5">
          {formatDate(createdAt)}
        </StyledText>
      </View>
      <View className="flex-1">
        <StyledText variant="medium" className="text-ink-500 text-xs">
          Last Updated
        </StyledText>
        <StyledText variant="semibold" className="text-ink-700 text-sm mt-0.5">
          {formatDate(updatedAt)}
        </StyledText>
      </View>
    </View>
  );
}