import { ICON_COLOR } from '@/lib/theme';
import { isWideLogo, providerLabel, providerLogo } from '@/lib/walletProviders';
import { FontAwesome } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { View } from 'react-native';

interface ProviderLogoProps {
  /** Provider or network key; null shows a generic icon. */
  id: string | null | undefined;
  size?: 'sm' | 'md';
  /** Icon shown when there is no logo. */
  fallback?: 'bank' | 'mobile';
}

const HEIGHT = { sm: 32, md: 56 } as const;

export function ProviderLogo({
  id,
  size = 'sm',
  fallback = 'bank',
}: ProviderLogoProps) {
  const logo = providerLogo(id);
  const height = HEIGHT[size];
  const width = isWideLogo(id) ? Math.round(height * 1.75) : height;
  const label = providerLabel(id);

  return (
    // Pure white on purpose: several logo files are opaque white and would show a box on paper tones.
    <View
      className="rounded-lg border border-paper-300 bg-white items-center justify-center overflow-hidden"
      style={{ width, height }}
      accessible={!!label}
      accessibilityRole="image"
      {...(label ? { accessibilityLabel: label } : {})}
    >
      {logo ? (
        <Image
          source={logo as number}
          contentFit="contain"
          style={{ width: width - 6, height: height - 6 }}
        />
      ) : (
        <FontAwesome
          name={fallback}
          size={height * 0.45}
          color={ICON_COLOR.inkMuted}
        />
      )}
    </View>
  );
}
