import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, AppState, Linking, Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { StyledText } from '@/components/elements';
import { SettingsRow } from '@/components/settings/SettingsPrimitives';
import {
  enableNotifications,
  getNotificationPermission,
} from '@/lib/notifications';
import { useToastStore } from '@/stores';

type Permission = { granted: boolean; canAskAgain: boolean };

/** Shows system notification permission and lets the owner turn it on or jump to phone settings. */
export function NotificationsCard() {
  const { t } = useTranslation('settings');
  const addToast = useToastStore((s) => s.addToast);
  const [perm, setPerm] = useState<Permission | null>(null);
  const [busy, setBusy] = useState<boolean>(false);

  const refresh = useCallback(async () => {
    setPerm(await getNotificationPermission());
  }, []);

  useEffect(() => {
    void refresh();
    // The owner may change the permission in phone settings and come back.
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') void refresh();
    });
    return () => sub.remove();
  }, [refresh]);

  const granted = perm?.granted ?? false;
  const canPrompt = !granted && (perm?.canAskAgain ?? true);

  const onPress = async () => {
    if (!canPrompt) {
      await Linking.openSettings();
      return;
    }
    setBusy(true);
    try {
      if (await enableNotifications()) {
        addToast({ message: t('notifications.enabled_toast'), variant: 'success' });
      }
    } finally {
      await refresh();
      setBusy(false);
    }
  };

  const label = granted
    ? t('notifications.manage')
    : canPrompt
      ? t('notifications.enable')
      : t('notifications.open_settings');

  return (
    <View>
      <SettingsRow
        label={t('notifications.status')}
        value={granted ? t('notifications.on') : t('notifications.off')}
        icon="bell"
        {...(!granted && !canPrompt
          ? { subtitle: t('notifications.blocked_help') }
          : {})}
      />
      <View className="px-4 pb-4">
        <Pressable
          onPress={onPress}
          disabled={busy || perm === null}
          accessibilityRole="button"
          accessibilityLabel={label}
          style={{ minHeight: 48 }}
          className={`items-center justify-center rounded-2xl active:opacity-80 disabled:opacity-50 ${
            granted ? 'border border-paper-300 bg-paper-50' : 'bg-cinnamon-500'
          }`}
        >
          {busy ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <StyledText
              variant="extrabold"
              className={`text-base ${granted ? 'text-ink-700' : 'text-paper-50'}`}
            >
              {label}
            </StyledText>
          )}
        </Pressable>
      </View>
    </View>
  );
}
