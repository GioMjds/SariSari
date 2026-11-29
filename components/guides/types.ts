import type { ComponentRef } from 'react';
import type { View } from 'react-native';
import type { SariState } from '@/components/mascot';

/** The instance type of a <View> ref. Derived from the component so it survives RN typing changes. */
export type ViewInstance = ComponentRef<typeof View>;

export type GuideStep = {
  /** i18n key prefix: `guides:<key>.title|body`. */
  key: string;
  /** <GuideTarget> ids to spotlight together. More than one makes a "connection" step. */
  targets: readonly string[];
};

export type GuideDefinition = {
  /** Bump to show the guide again to users who finished an older version. */
  version: number;
  /** Sari pose shown beside the step text. Defaults to 'onboarding'. */
  mascot?: SariState;
  steps: readonly GuideStep[];
  /** Target lit on the final "your turn" step. Tapping it runs its action and ends the guide. */
  firstAction?: string;
};

/** A step as the provider runs it; the final one is always the generated "your turn" step. */
export type ResolvedStep = GuideStep & { end: boolean };

export type TargetRect = {
  x: number;
  y: number;
  width: number;
  height: number;
};

/** A spotlight cutout: the padded target rect plus its corner radius. */
export type Hole = TargetRect & { radius: number };

/** Version-neutral ref shape (works with React 18 and 19 typings). */
export type TargetRef = { current: ViewInstance | null };

export type TargetEntry = { ref: TargetRef; radius: number; padding: number };
