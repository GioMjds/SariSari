import { StyledText } from '@/components/elements';
import { ICON_COLOR } from '@/lib/theme';
import type { SaleCorrection } from '@/types/corrections.types';
import { humanize, parseStoredTimestamp } from '@/utils';
import { FontAwesome } from '@expo/vector-icons';
import { format } from 'date-fns';
import { View } from 'react-native';
import { NOTICE_CARD_CLASS } from './layout';

interface SaleCancelledNoticeProps {
  /** Cancellation wording from getCancelledKind, e.g. "Voided". */
  note: string;
  cancelledAt: string | null | undefined;
  /** Latest correction, used for the reason, actor and note. */
  correction?: SaleCorrection | undefined;
}

// Explains who cancelled the sale, why, and that stock came back.
export function SaleCancelledNotice({ note, cancelledAt, correction }: SaleCancelledNoticeProps) {
  const at = parseStoredTimestamp(cancelledAt);

  return (
    <View accessible className={NOTICE_CARD_CLASS}>
      <FontAwesome name="info-circle" size={14} color={ICON_COLOR.inkMuted} style={{ marginTop: 2 }} />
      <View className="ml-2 flex-1">
        <StyledText variant="extrabold" className="text-ink-900 text-sm">
          {note}
          {at ? ` on ${format(at, 'MMM d, yyyy · h:mm a')}` : ''}
        </StyledText>
        {correction && correction.kind !== 'price_correction' && (
          <StyledText variant="regular" className="text-ink-700 text-sm mt-1">
            {humanize(correction.actorReasonCode)}
            {correction.actorUser ? ` · by ${correction.actorUser}` : ''}
          </StyledText>
        )}
        {correction?.actorNote ? (
          <StyledText variant="regular" className="text-ink-500 text-sm mt-1">
            {`"${correction.actorNote}"`}
          </StyledText>
        ) : null}
        <StyledText variant="regular" className="text-ink-500 text-xs mt-1.5">
          Stock was restored. Not counted in sales totals.
        </StyledText>
      </View>
    </View>
  );
}
