import { useTranslation } from 'react-i18next';
import { StyledText } from '@/components/elements';
import type { OverrideReasonCode } from '@/types/credits.types';
import { OVERRIDE_REASON_KEYS } from './OverrideReasonModal';

interface OverrideReasonLabelProps {
  code: OverrideReasonCode;
}

export function OverrideReasonLabel({ code }: OverrideReasonLabelProps) {
  const { t } = useTranslation('utang');
  const key = OVERRIDE_REASON_KEYS[code];
  return (
    <StyledText variant="medium" className="text-ink-600 text-xs">
      {key ? t(key) : code}
    </StyledText>
  );
}
