import { Alert } from '@/utils';
import { useNavigation } from 'expo-router';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';

/** Asks before leaving a form with unsaved input. Call the returned function after a successful save. */
export function useDiscardGuard(dirty: boolean): () => void {
  const { t } = useTranslation('eServices');
  const navigation = useNavigation();
  const saved = useRef(false);

  useEffect(
    () =>
      navigation.addListener('beforeRemove', (e) => {
        if (!dirty || saved.current) return;
        e.preventDefault();
        Alert.alert(t('discardTitle'), t('discardBody'), [
          { text: t('discardKeep'), style: 'cancel' },
          {
            text: t('discardConfirm'),
            style: 'destructive',
            onPress: () => navigation.dispatch(e.data.action),
          },
        ]);
      }),
    [navigation, dirty, t],
  );

  return () => {
    saved.current = true;
  };
}
