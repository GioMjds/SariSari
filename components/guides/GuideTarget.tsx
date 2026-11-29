import React, { useEffect, useRef } from 'react';
import { View, type ViewProps } from 'react-native';
import { useGuide } from './GuideProvider';
import type { ViewInstance } from './types';

type Props = ViewProps & {
  /** Must match a `targetId` in registry.ts, e.g. "reports.summary". */
  id: string;
};

/**
 * Wrap any element a guide should spotlight.
 * Renders a plain <View>, so pass `style` to keep your existing layout.
 */
export function GuideTarget({ id, children, ...rest }: Props) {
  const ref = useRef<ViewInstance>(null);
  const { registerTarget } = useGuide();

  useEffect(() => registerTarget(id, ref), [id, registerTarget]);

  // collapsable={false} keeps the native view alive on Android so it can be measured.
  return (
    <View ref={ref} collapsable={false} {...rest}>
      {children}
    </View>
  );
}
