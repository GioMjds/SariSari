import type { FontAwesome } from '@expo/vector-icons';

export type LegalDocId =
  'privacy' | 'terms' | 'data' | 'permissions' | 'credit';

export interface LegalDoc {
  id: LegalDocId;
  icon: keyof typeof FontAwesome.glyphMap;
  // Paragraph count per section. Keys: `${id}S${i}H` and `${id}S${i}P${j}`, 1-based.
  sections: readonly number[];
}

export const LEGAL_DOCS = [
  { id: 'privacy', icon: 'lock', sections: [2, 2, 1, 2, 1, 2] },
  { id: 'terms', icon: 'file-text-o', sections: [1, 1, 1, 2, 1, 2] },
  { id: 'data', icon: 'database', sections: [2, 2, 1, 2] },
  { id: 'permissions', icon: 'shield', sections: [1, 1, 1, 2] },
  { id: 'credit', icon: 'users', sections: [1, 2, 1, 1] },
] satisfies readonly LegalDoc[];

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
