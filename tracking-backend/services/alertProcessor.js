const { emitUserAlert } = require('../socket.manager');
const db = require('../config/db');
const { sendPushNotification } = require('./notificationService');

const ALARM_MAP = {
  SOS: { column: 'sos_alerts', title: 'Emergency SOS', body: 'SOS button has been pressed!' },
  POWER_CUT: { column: 'power_cut_alerts', title: 'Power disconnected', body: 'External power has been disconnected.' },
  LOW_BATTERY: { column: 'low_battery_alerts', title: 'Low battery', body: 'Tracker battery is critically low.' },
  VIBRATION: { column: 'vibration_alerts', title: 'Vibration alert', body: 'Vehicle vibration detected.' },
  OVERSPEED: { column: 'overspeed_alerts', title: 'Speeding alert', body: 'Vehicle has exceeded the speed limit.' },
  GEOFENCE_EXIT: { column: 'geofence_alerts', title: 'Geo-fence alert', body: 'Vehicle has left the safe zone.' },
  TEST: { column: null, title: 'PARTH test notification', body: 'This is a test vehicle alert. Your notification connection is working.' },
};
async function processAlert(userId, vehicleid, alarmType, lat, lng) {
  const config = ALARM_MAP[alarmType];
  if (!config) throw new Error('Unsupported alarm type.');
  const { rows: vehicles } = await db.query(
    'SELECT license_plate FROM vehicles WHERE vehicle_id=$1 AND user_id=$2 AND is_deleted=FALSE', [vehicleid, userId]);
  if (!vehicles.length) throw new Error('Vehicle does not belong to this user.');
  const title = `${config.title} · ${vehicles[0].license_plate}`;
  const { rows: inserted } = await db.query(
    'INSERT INTO alerts (user_id, vehicle_id, alert_type, message, lat, lng, created_at) VALUES ($1,$2,$3,$4,$5,$6,NOW()) RETURNING alert_id',
    [userId, vehicleid, alarmType, config.body, lat, lng]);
  const alertId = inserted[0].alert_id;
  let enabled = true;
  if (config.column) {
    const { rows } = await db.query(`SELECT ${config.column} FROM user_settings WHERE user_id=$1`, [userId]);
    enabled = rows.length === 0 || rows[0][config.column] !== false;
  }
  emitUserAlert(userId, { alertId, vehicleid, alarmType, title, body: config.body, lat, lng, notify: enabled });
  let delivery = { status: 'disabled' };
  if (enabled) {
    try {
      delivery = await sendPushNotification(userId, { title, body: config.body, data: { alertId, alarmType, vehicleid, lat, lng } });
    } catch (error) {
      // Preserve the stored alert and live event even when the push provider fails.
      console.error('Push submission failed:', error.message);
      delivery = { status: 'failed' };
    }
  }
  console.log(`[Alert] ${alarmType} vehicle=${vehicleid} push=${delivery.status}`);
  return { alertId, delivery };
}
module.exports = { processAlert };
