import { StyledText } from '@/components/elements';
import { ICON_COLOR } from '@/lib/theme';
import type { SaleCorrection } from '@/types/corrections.types';
import { humanize, parseStoredTimestamp } from '@/utils';
import { FontAwesome } from '@expo/vector-icons';
import { format } from 'date-fns';
import { View } from 'react-native';
import { NOTICE_CARD_CLASS } from './layout';

interface SalePriceFixNoticeProps {
  correction: SaleCorrection;
}

// One-line note that a line price was corrected, with when and why.
export function SalePriceFixNotice({ correction }: SalePriceFixNoticeProps) {
  // The row type says Date but SQLite hands back a string, and String() reads both.
  const at = parseStoredTimestamp(String(correction.createdAt));

  return (
    <View accessible className={NOTICE_CARD_CLASS}>
      <FontAwesome name="pencil" size={13} color={ICON_COLOR.inkMuted} style={{ marginTop: 2 }} />
      <StyledText variant="medium" className="text-ink-700 text-sm ml-2 flex-1">
        Price corrected
        {at ? ` on ${format(at, 'MMM d · h:mm a')}` : ''}
        {` · ${humanize(correction.actorReasonCode)}`}
      </StyledText>
    </View>
  );
}
