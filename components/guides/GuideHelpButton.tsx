import React from 'react';
import { Pressable } from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useActiveGuideId } from './activeGuide';
import { useGuide } from './GuideProvider';

/**
 * Round "?" for the store header, styled like the bell. Replays the focused screen's guide
 * and renders nothing on screens without one.
 */
export function GuideHelpButton() {
  const { t } = useTranslation('guides');
  const { start } = useGuide();
  const activeId = useActiveGuideId();

  if (!activeId) return null;

  return (
    <Pressable
      onPress={() => start(activeId)}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={t('helpLabel')}
      className="w-11 h-11 rounded-full bg-paper-50 items-center justify-center border border-ink-100 shadow-sm"
    >
      <FontAwesome5 name="question" size={16} className="text-ink-600" />
    </Pressable>
  );
}
