import { isRunningInExpoGo } from 'expo';
import { Platform } from 'react-native';

// Match the runtime detection used by expo-notifications itself.
export const isExpoGo = isRunningInExpoGo();
let modulePromise;
let customChannelReady = false;
export async function getNotificationsModule() {
  if (Platform.OS === 'web') return null;
  if (!modulePromise) {
    modulePromise = import('expo-notifications').then(async notifications => {
      notifications.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false,
        }),
      });
      if (Platform.OS === 'android' && !isExpoGo) {
        try {
          await notifications.setNotificationChannelAsync('default', {
            name: 'Vehicle alerts', importance: notifications.AndroidImportance.HIGH,
            vibrationPattern: [0, 250, 250, 250],
          });
          customChannelReady = true;
        } catch (error) {
          // Custom channel management can fail in a host/native runtime. The
          // built-in Android fallback channel can still deliver local alerts.
          console.warn('Using the system notification channel:', error.message);
        }
      }
      return notifications;
    }).catch(error => { modulePromise = undefined; throw error; });
  }
  return modulePromise;
}
export async function ensureNotificationPermission(request = false) {
  const notifications = await getNotificationsModule();
  if (!notifications) return { granted: false, canAskAgain: false, mode: 'web' };
  let permission = await notifications.getPermissionsAsync();
  if (!permission.granted && request && permission.canAskAgain !== false) {
    permission = await notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: true, allowBadge: true } });
  }
  return { granted: permission.granted || permission.status === 'granted', canAskAgain: permission.canAskAgain !== false,
    mode: isExpoGo ? 'local' : 'push' };
}
export async function presentLocalVehicleAlert(alert) {
  try {
    const permission = await ensureNotificationPermission(false);
    if (!permission.granted) return false;
    const notifications = await getNotificationsModule();
    await notifications.scheduleNotificationAsync({
      identifier: `vehicle-alert-${alert.alertId}`,
      content: { title: alert.title || 'Vehicle alert', body: alert.body,
        sound: 'default', data: { alertId: alert.alertId, vehicleid: alert.vehicleid } },
      trigger: Platform.OS === 'android' && customChannelReady ? { channelId: 'default' } : null,
    });
    return true;
  } catch (error) {
    // Let the live-alert hook show its in-app fallback rather than dropping it.
    console.warn('Local notification unavailable:', error.message);
    return false;
  }
}
