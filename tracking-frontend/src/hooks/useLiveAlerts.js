import { useEffect } from 'react';
import { Alert, DeviceEventEmitter } from 'react-native';
import { io } from 'socket.io-client';
import { router } from 'expo-router';
import { isExpoGo, presentLocalVehicleAlert } from '../notifications/deviceNotifications';
import { SERVER_URL } from '../config/api';
import { getAuthToken } from '../services/authService';

export function useLiveAlerts() {
  useEffect(() => {
    let active = true;
    let socket;
    async function connect() {
      const token = await getAuthToken();
      if (!active || !token) return;
      socket = io(SERVER_URL, { auth: { token }, transports: ['websocket'] });
      socket.on('new_alert', data => {
        if (!active) return;
        DeviceEventEmitter.emit('alerts_updated');
        if (data.notify && isExpoGo) {
          presentLocalVehicleAlert(data).then(shown => {
            if (!active || shown) return;
            Alert.alert(data.title || 'Vehicle alert', data.body, [
              { text: 'Close', style: 'cancel' },
              { text: 'View', onPress: () => router.push('/(app)/alerts') },
            ]);
          }).catch(error => console.warn('Could not show notification:', error.message));
        }
      });
      socket.on('connect_error', error => console.warn('Live alert connection:', error.message));
    }
    connect().catch(error => console.warn('Could not start live alerts:', error.message));
    return () => { active = false; socket?.disconnect(); };
  }, []);
}
