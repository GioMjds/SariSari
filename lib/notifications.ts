import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { listPermits } from '@/database/storePermits';
import { listSuppliers } from '@/database/suppliers';
import { formatLong } from '@/lib/calendar';
import i18n from '@/lib/i18n';
import {
  buildPermitReminders,
  PERMIT_CHANNEL,
  PERMIT_REMINDER_TYPE,
} from '@/lib/permitReminders';
import {
  buildVisitReminders,
  VISIT_CHANNEL,
  VISIT_REMINDER_TYPE,
} from '@/lib/visitReminders';

const TAG = '[Notifications]';

// Configure foreground presentation
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function requestNotificationPermissions(): Promise<boolean> {
  try {
    const { status: existingStatus } =
      await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    return finalStatus === 'granted';
  } catch (error) {
    console.error(`${TAG} Error requesting notification permissions:`, error);
    return false;
  }
}

export async function getNotificationPermissionStatus(): Promise<boolean> {
  try {
    const { status } = await Notifications.getPermissionsAsync();
    return status === 'granted';
  } catch (error) {
    console.error(`${TAG} Error checking notification status:`, error);
    return false;
  }
}

export async function getNotificationPermission(): Promise<{
  granted: boolean;
  canAskAgain: boolean;
}> {
  try {
    const { status, canAskAgain } = await Notifications.getPermissionsAsync();
    return {
      granted: status === 'granted',
      canAskAgain: canAskAgain !== false,
    };
  } catch (error) {
    console.error(`${TAG} Error reading notification permission:`, error);
    return { granted: false, canAskAgain: false };
  }
}

/** Asks the system for permission, then schedules reminders; channels first because Android 13+ needs one to show the prompt. */
export async function enableNotifications(): Promise<boolean> {
  await setupNotificationChannels();
  const granted = await requestNotificationPermissions();
  if (granted) {
    await syncPermitReminders();
    await syncVisitReminders();
  }
  return granted;
}

export async function setupNotificationChannels(): Promise<void> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('low-stock-channel', {
      name: 'Low Stock Alerts',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#FF6B00',
    });

    await Notifications.setNotificationChannelAsync('overdue-debt-channel', {
      name: 'Overdue Credit Reminders',
      importance: Notifications.AndroidImportance.DEFAULT,
      lightColor: '#E53E3E',
    });

    await Notifications.setNotificationChannelAsync(PERMIT_CHANNEL, {
      name: 'Permit Expiry Reminders',
      importance: Notifications.AndroidImportance.DEFAULT,
    });

    await Notifications.setNotificationChannelAsync(VISIT_CHANNEL, {
      name: 'Supplier Visit Reminders',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
}

async function cancelScheduledOfType(type: string): Promise<void> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled
      .filter((n) => n.content.data?.['type'] === type)
      .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
  );
}

/**
 * Cancels every scheduled supplier visit reminder and schedules them again from the saved visit days.
 * The text has no item count because stock changes after scheduling; the tap opens the live list.
 */
export async function syncVisitReminders(): Promise<void> {
  try {
    if (!(await getNotificationPermissionStatus())) return;

    await cancelScheduledOfType(VISIT_REMINDER_TYPE);

    for (const r of buildVisitReminders(await listSuppliers())) {
      await Notifications.scheduleNotificationAsync({
        identifier: r.identifier,
        content: {
          title: i18n.t('inventory:visitReminderTitle'),
          body: i18n.t('inventory:visitReminderBody', {
            supplier: r.supplierName,
          }),
          sound: 'default',
          data: {
            targetPath: `/settings/palengke-sheet?supplierId=${encodeURIComponent(r.supplierId)}`,
            type: VISIT_REMINDER_TYPE,
          },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: r.date,
          ...(Platform.OS === 'android' ? { channelId: VISIT_CHANNEL } : {}),
        },
      });
    }
  } catch (error) {
    console.error(`${TAG} Error syncing visit reminders:`, error);
  }
}

/**
 * Cancels every scheduled permit reminder and schedules them again from the saved permits.
 * Text follows the language at the time of the sync, so a language change shows on the next one.
 */
export async function syncPermitReminders(): Promise<void> {
  try {
    if (!(await getNotificationPermissionStatus())) return;

    await cancelScheduledOfType(PERMIT_REMINDER_TYPE);

    for (const r of buildPermitReminders(await listPermits())) {
      await Notifications.scheduleNotificationAsync({
        identifier: r.identifier,
        content: {
          title: i18n.t('permits:reminderTitle'),
          body: i18n.t('permits:reminderBody', {
            name: r.name,
            date: formatLong(r.expiresOn) ?? r.expiresOn,
          }),
          sound: 'default',
          data: { targetPath: '/settings/permits', type: PERMIT_REMINDER_TYPE },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: r.date,
          ...(Platform.OS === 'android' ? { channelId: PERMIT_CHANNEL } : {}),
        },
      });
    }
  } catch (error) {
    console.error(`${TAG} Error syncing permit reminders:`, error);
  }
}

export async function updateAppIconBadge(count: number): Promise<void> {
  try {
    const validCount = Math.max(0, count);
    await Notifications.setBadgeCountAsync(validCount);
  } catch (error) {
    console.error(`${TAG} Error setting badge count:`, error);
  }
}

export async function triggerLowStockNotification(
  productName: string,
  quantity: number,
): Promise<string | null> {
  try {
    const notificationId = await Notifications.scheduleNotificationAsync({
      content: {
        title: `Low Stock Alert: ${productName}`,
        body:
          quantity === 0
            ? `${productName} is out of stock! Tap to restock.`
            : `Only ${quantity} item${quantity === 1 ? '' : 's'} remaining in inventory. Tap to restock.`,
        sound: 'default',
        data: { targetPath: '/notifications', type: 'low_stock' },
      },
      trigger:
        Platform.OS === 'android' ? { channelId: 'low-stock-channel' } : null,
    });
    return notificationId;
  } catch (error) {
    console.error(`${TAG} Error triggering low stock notification:`, error);
    return null;
  }
}

/** One notification for several new alerts of a type, so a backlog never fires one per item. */
export async function triggerAlertSummaryNotification(
  type: 'low_stock' | 'overdue_debts',
  count: number,
): Promise<string | null> {
  const isStock = type === 'low_stock';
  try {
    return await Notifications.scheduleNotificationAsync({
      content: {
        title: isStock ? 'Low Stock Alert' : 'Overdue Credit',
        body: isStock
          ? `${count} items are low or out of stock. Tap to restock.`
          : `${count} customers have overdue balances. Tap to collect.`,
        sound: 'default',
        data: {
          targetPath: '/notifications',
          type,
        },
      },
      trigger:
        Platform.OS === 'android'
          ? {
              channelId: isStock ? 'low-stock-channel' : 'overdue-debt-channel',
            }
          : null,
    });
  } catch (error) {
    console.error(
      `${TAG} Error triggering ${type} summary notification:`,
      error,
    );
    return null;
  }
}

export async function triggerOverdueDebtNotification(
  customerName: string,
  amountFormatted: string,
): Promise<string | null> {
  try {
    const notificationId = await Notifications.scheduleNotificationAsync({
      content: {
        title: `Overdue Credit: ${customerName}`,
        body: `Outstanding balance of ${amountFormatted} requires collection.`,
        sound: 'default',
        data: { targetPath: '/notifications', type: 'overdue_debts' },
      },
      trigger:
        Platform.OS === 'android'
          ? { channelId: 'overdue-debt-channel' }
          : null,
    });
    return notificationId;
  } catch (error) {
    console.error(`${TAG} Error triggering overdue debt notification:`, error);
    return null;
  }
}
