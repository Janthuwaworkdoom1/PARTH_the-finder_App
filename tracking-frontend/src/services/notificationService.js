import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL } from "../config/api";
export const saveExpoPushToken = async (token, jwt) => {
  const response = await fetch(`${API_URL}/users/save-token`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${jwt}` },
    body: JSON.stringify({ expoPushToken: token }),
  });
  if (!response.ok) throw new Error("Could not save push notification token.");
  await AsyncStorage.setItem("expoPushToken", token);
};

export async function sendTestVehicleAlert(vehicleId) {
  const { getAuthToken } = await import('./authService');
  const token = await getAuthToken();
  const response = await fetch(`${API_URL}/v1/alerts/test`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(vehicleId ? { vehicleId } : {}),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Could not send test notification.');
  return data;
}

export async function enableNotificationsOnDevice() {
  const { registerForPushNotificationsAsync } = await import('../hooks/usePushNotifications');
  const { getAuthToken } = await import('./authService');
  const { ensureNotificationPermission } = await import('../notifications/deviceNotifications');
  const pushToken = await registerForPushNotificationsAsync();
  if (pushToken) {
    const jwt = await getAuthToken();
    if (!jwt) throw new Error('Please log in to enable vehicle notifications.');
    await saveExpoPushToken(pushToken, jwt);
  }
  return ensureNotificationPermission(false);
}
