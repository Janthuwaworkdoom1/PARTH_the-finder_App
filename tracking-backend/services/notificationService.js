const db = require('../config/db');

async function sendPushNotification(userId, payload) {
  const { rows } = await db.query('SELECT expo_push_token FROM users WHERE user_id = $1', [userId]);
  const expoToken = rows[0]?.expo_push_token;
  if (!expoToken) return { status: 'skipped', reason: 'no-token' };
  const response = await fetch('https://exp.host/--/api/v2/push/send', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(process.env.EXPO_ACCESS_TOKEN ? { Authorization: `Bearer ${process.env.EXPO_ACCESS_TOKEN}` } : {}),
    },
    body: JSON.stringify({ to: expoToken, sound: 'default', title: payload.title, body: payload.body, data: payload.data || {}, channelId: 'default', priority: 'high' }),
    signal: AbortSignal.timeout(10000),
  });
  const result = await response.json();
  const ticket = Array.isArray(result.data) ? result.data[0] : result.data;
  if (!response.ok || !ticket || ticket.status !== 'ok') {
    if (ticket?.details?.error === 'DeviceNotRegistered') {
      await db.query('UPDATE users SET expo_push_token = NULL WHERE user_id = $1 AND expo_push_token = $2', [userId, expoToken]);
    }
    throw new Error(ticket?.message || result.errors?.[0]?.message || 'Expo rejected the push notification.');
  }
  // A ticket means accepted by Expo, not confirmed delivery to the device.
  return { status: 'accepted', ticketId: ticket.id };
}
module.exports = { sendPushNotification };
