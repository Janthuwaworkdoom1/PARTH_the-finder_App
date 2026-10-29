import { DeviceEventEmitter } from 'react-native';
import { useEffect } from 'react';
import { router } from 'expo-router';
import { getNotificationsModule } from '../notifications/deviceNotifications';

export function useNotificationNavigation() {
  useEffect(() => {
    let active = true;
    let responses, received;
    let lastId;
    const navigate = response => {
      if (!active || !response) return;
      const data = response.notification.request.content.data;
      if (!data?.alertId) return;
      const identifier = response.notification.request.identifier;
      if (identifier === lastId) return;
      lastId = identifier;
      router.push('/(app)/alerts');
    };
    getNotificationsModule().then(notifications => {
      if (!active || !notifications) return;
      notifications.getLastNotificationResponseAsync().then(navigate).catch(console.warn);
      responses = notifications.addNotificationResponseReceivedListener(navigate);
      received = notifications.addNotificationReceivedListener(() => DeviceEventEmitter.emit('alerts_updated'));
    }).catch(error => console.warn('Notifications unavailable:', error.message));
    return () => { active = false; responses?.remove(); received?.remove(); };
  }, []);
}
