import Constants from 'expo-constants';
import { ensureNotificationPermission, getNotificationsModule, isExpoGo } from '../notifications/deviceNotifications';

export async function registerForPushNotificationsAsync() {
  const permission = await ensureNotificationPermission(true);
  if (!permission.granted) return null;
  if (isExpoGo) {
    console.info('Local vehicle notification banners enabled in Expo Go. Remote push requires an installed build.');
    return null;
  }
  const notifications = await getNotificationsModule();
  const projectId = Constants.easConfig?.projectId ?? Constants.expoConfig?.extra?.eas?.projectId;
  if (!projectId) throw new Error('Expo EAS project ID is missing.');
  return (await notifications.getExpoPushTokenAsync({ projectId })).data;
}
