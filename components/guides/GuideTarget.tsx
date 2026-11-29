import React, { useEffect, useRef } from 'react';
import { View, type GestureResponderEvent, type ViewProps } from 'react-native';
import { useOptionalGuide } from './GuideProvider';
import { guideTheme } from './theme';
import type { ViewInstance } from './types';

type Props = ViewProps & {
  /** Must match a target id in registry.ts, e.g. "pos.search" or "tab.home". */
  id: string;
  /** Corner radius of the spotlight hole. */
  radius?: number;
  /** Space between the element and the hole edge; negative shrinks it (adjacent tabs). */
  padding?: number;
};

/**
 * Wrap any element a guide should spotlight.
 * Renders a plain <View>, so pass `className` or `style` to keep your existing layout.
 */
export function GuideTarget({
  id,
  radius = guideTheme.cutoutRadius,
  padding = guideTheme.cutoutPadding,
  onTouchEnd,
  children,
  ...rest
}: Props) {
  const ref = useRef<ViewInstance>(null);
  const guide = useOptionalGuide();
  const registerTarget = guide?.registerTarget;

  useEffect(
    () => registerTarget?.(id, { ref, radius, padding }),
    [id, radius, padding, registerTarget],
  );

  // Touch events bubble without claiming the responder, so the child's own onPress still runs.
  const handleTouchEnd = (e: GestureResponderEvent) => {
    guide?.touched(id);
    onTouchEnd?.(e);
  };

  // collapsable={false} keeps the native view alive on Android so it can be measured.
  return (
    <View ref={ref} collapsable={false} onTouchEnd={handleTouchEnd} {...rest}>
      {children}
    </View>
  );
}
