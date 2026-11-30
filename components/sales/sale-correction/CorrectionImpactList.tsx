import { StyledText } from '@/components/elements';
import { ICON_COLOR } from '@/lib/theme';
import { FontAwesome } from '@expo/vector-icons';
import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import type { ImpactLine } from './correctionImpact';

interface CorrectionImpactListProps {
  lines: ImpactLine[];
}

// "What will happen" footer shared by the void, refund and price-correction cards.
export const CorrectionImpactList = memo(function CorrectionImpactList({
  lines,
}: CorrectionImpactListProps) {
  const { t } = useTranslation('corrections');
  return (
    <View className="px-4 py-3 border-t border-ink-100 bg-paper-100 gap-2">
      <StyledText variant="extrabold" className="text-ink-500 text-xs label-caps">
        {t('sc_what_happens')}
      </StyledText>
      {lines.map((line) => (
        <View key={line.key} className="flex-row items-start">
          <View className="w-6 pt-0.5 items-center">
            <FontAwesome name={line.icon} size={13} color={ICON_COLOR.inkMuted} />
          </View>
          <StyledText
            variant="regular"
            className="text-ink-800 text-sm flex-1 ml-2"
            style={{ lineHeight: 20 }}
          >
            {t(line.key, line.params ?? {})}
          </StyledText>
        </View>
      ))}
    </View>
  );
});
