import type { ComponentRef } from 'react';
import type { View } from 'react-native';
import type { SariState } from '@/components/mascot';

/** The instance type of a <View> ref. Derived from the component so it survives RN typing changes. */
export type ViewInstance = ComponentRef<typeof View>;

export type GuideStep = {
  /** Must match the `id` prop of a mounted <GuideTarget>. Also the i18n key prefix: `guides:<targetId>.title|body`. */
  targetId: string;
};

export type GuideDefinition = {
  /** Bump to show the guide again to users who finished an older version. */
  version: number;
  /** Sari pose shown beside the step text. Defaults to 'onboarding'. */
  mascot?: SariState;
  steps: readonly GuideStep[];
};

export type TargetRect = {
  x: number;
  y: number;
  width: number;
  height: number;
};

/** Version-neutral ref shape (works with React 18 and 19 typings). */
export type TargetRef = { current: ViewInstance | null };
