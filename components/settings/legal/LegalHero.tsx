import { FontAwesome } from '@expo/vector-icons';
import { View } from 'react-native';
import { SariWordmark } from '@/components/brand/SariWordmark';
import { StyledText } from '@/components/elements';
import type { LegalDoc } from './legalDocs';

interface LegalHeroProps {
  icon: LegalDoc['icon'];
  note: string;
  updated: string;
}

export function LegalHero({ icon, note, updated }: LegalHeroProps) {
  return (
    <View className="mt-5 rounded-2xl border border-paper-300 bg-paper-50 p-4 shadow-paper">
      <View className="flex-row items-center justify-between">
        <SariWordmark height={30} decorative />
        <View
          className="h-10 w-10 items-center justify-center rounded-full bg-persimmon-50"
          importantForAccessibility="no-hide-descendants"
        >
          <FontAwesome name={icon} size={16} color="#C8460F" />
        </View>
      </View>
      <StyledText
        variant="regular"
        className="mt-4 text-sm leading-6 text-ink-600"
      >
        {note}
      </StyledText>
      <View className="mt-3 self-start rounded-full border border-paper-300 bg-paper-100 px-3 py-1">
        <StyledText variant="semibold" className="text-xs text-ink-600">
          {updated}
        </StyledText>
      </View>
    </View>
  );
}
