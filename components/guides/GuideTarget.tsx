import React, { useEffect, useRef } from 'react';
import { View, type GestureResponderEvent, type ViewProps } from 'react-native';
import { useOptionalGuide } from './GuideProvider';
import { guideTheme } from './theme';
import type { ViewInstance } from './types';

type Props = ViewProps & {
  id: string;
  radius?: number;
  padding?: number;
};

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

  const handleTouchEnd = (e: GestureResponderEvent) => {
    guide?.touched(id);
    onTouchEnd?.(e);
  };

  return (
    <View ref={ref} collapsable={false} onTouchEnd={handleTouchEnd} {...rest}>
      {children}
    </View>
  );
}
