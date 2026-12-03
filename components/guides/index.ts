export { GuideProvider, useGuide } from './GuideProvider';
export { GuideTarget } from './GuideTarget';
export { GuideHelpButton } from './GuideHelpButton';
export { useScreenGuide } from './useScreenGuide';
export { GUIDES, type GuideId } from './registry';
export { resetGuide, hasSeenGuide } from './storage';
export type { GuideStep, GuideDefinition } from './types';
// Spotlight building blocks, shared with the onboarding spotlight.
export { guideTheme } from './theme';
export { computeCaretLeft, computeCutout, isWithinBand } from './layout';
export {
  measureNode,
  measureScrollViewport,
  scrollNodeIntoView,
  type ScrollRef,
} from './scroll';
export type { TargetRect, ViewInstance } from './types';
