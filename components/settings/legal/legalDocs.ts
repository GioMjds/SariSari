import type { FontAwesome } from '@expo/vector-icons';

export type LegalDocId =
  | 'privacy'
  | 'terms'
  | 'licenses'
  | 'data'
  | 'permissions'
  | 'credit';

export interface LegalDoc {
  id: LegalDocId;
  icon: keyof typeof FontAwesome.glyphMap;
  // Paragraph count per section. Keys: `${id}S${i}H` and `${id}S${i}P${j}`, 1-based.
  sections: readonly number[];
}

export const LEGAL_DOCS: readonly LegalDoc[] = [
  { id: 'privacy', icon: 'lock', sections: [2, 2, 1, 2, 1, 2] },
  { id: 'terms', icon: 'file-text-o', sections: [1, 1, 1, 2, 1, 2] },
  { id: 'licenses', icon: 'code', sections: [2] },
  { id: 'data', icon: 'database', sections: [2, 2, 1, 2] },
  { id: 'permissions', icon: 'shield', sections: [1, 1, 1, 2] },
  { id: 'credit', icon: 'users', sections: [1, 2, 1, 1] },
];

export const getLegalDoc = (id: string | undefined): LegalDoc | undefined =>
  LEGAL_DOCS.find((doc) => doc.id === id);

// Keys the locale files must define for one doc (used by the parity test).
export const legalDocKeys = (doc: LegalDoc): string[] => [
  `${doc.id}Title`,
  ...doc.sections.flatMap((count, i) => [
    `${doc.id}S${i + 1}H`,
    ...Array.from({ length: count }, (_, j) => `${doc.id}S${i + 1}P${j + 1}`),
  ]),
];

// Direct libraries shipped in the app. Each keeps its own license.
export const OPEN_SOURCE_PACKAGES: readonly string[] = [
  'react',
  'react-native',
  'expo',
  'expo-router',
  'expo-sqlite',
  'expo-camera',
  'expo-notifications',
  'expo-local-authentication',
  'expo-secure-store',
  'expo-auth-session',
  'expo-file-system',
  'expo-image',
  'expo-image-picker',
  'expo-media-library',
  'expo-print',
  'expo-sharing',
  'expo-updates',
  'nativewind',
  'tailwind-merge',
  'react-native-reanimated',
  'react-native-gesture-handler',
  'react-native-svg',
  'react-native-gifted-charts',
  'lottie-react-native',
  'moti',
  '@tanstack/react-query',
  'react-hook-form',
  'zustand',
  'date-fns',
  'fflate',
  'i18next',
  'react-i18next',
  '@react-native-async-storage/async-storage',
  '@expo/vector-icons',
];
