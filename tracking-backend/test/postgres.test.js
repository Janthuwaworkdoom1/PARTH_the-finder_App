const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { PGlite } = require('@electric-sql/pglite');
const database = new PGlite();
const query = async (sql, values) => {
  const result = await database.query(sql, values);
  return { ...result, rowCount: result.affectedRows ?? result.rows.length };
};
const dbPath = require.resolve('../config/db');
require.cache[dbPath] = { id: dbPath, filename: dbPath, loaded: true, exports: { query } };
let deletedImages = [];
const imagePath = require.resolve('../services/imageService');
require.cache[imagePath] = { id: imagePath, filename: imagePath, loaded: true, exports: {
  uploadProfileImage: async () => ({ secure_url: 'https://res.cloudinary.com/test/new.jpg', public_id: 'profiles/new' }),
  deleteProfileImage: async id => deletedImages.push(id),
} };
process.env.JWT_SECRET = 'test-only-secret';
const getRoute = (file, route, method) => {
  const layer = require(file).stack.find(x => x.route?.path === route && x.route.methods[method]);
  return layer.route.stack.at(-1).handle;
};
const register = getRoute('../routes/auth.routes', '/register', 'post');
const login = getRoute('../routes/auth.routes', '/login', 'post');
const addVehicle = getRoute('../routes/vehicle.routes', '/register', 'post');
const markRead = getRoute('../routes/alerts.routes', '/alerts/:id', 'put');
const updateSettings = getRoute('../routes/user.routes', '/settings/notifications', 'put');
const profile = getRoute('../routes/user.routes', '/update-profile', 'put');
const reset = getRoute('../routes/user.frogotpassword.routes', '/reset-password', 'post');
const detail = require('../controllers/vehicle.controller').getVehicleById;
const { processAlert } = require('../services/alertProcessor');
function response() {
  return { statusCode: 200, status(code) { this.statusCode = code; return this; }, json(body) { this.body = body; return this; }, send(body) { this.body = body; return this; } };
}
async function call(handler, userId, body = {}, params = {}, extra = {}) {
  const res = response();
  await handler({ user: { user_id: userId }, body, params, ...extra }, res);
  return res;
}

test('PostgreSQL application integration', async t => {
  try {
    await database.exec('CREATE ROLE anon; CREATE ROLE authenticated;');
    await database.exec(fs.readFileSync(path.join(__dirname, '../migrations/001_initial.sql'), 'utf8'));
    await t.test('registration, duplicate handling and login use PostgreSQL', async () => {
      const user = { name: 'Owner', email: 'owner@example.test', password: 'Strong123!', phone_number: '0771234567' };
      assert.equal((await call(register, null, user)).statusCode, 201);
      assert.equal((await call(register, null, user)).statusCode, 409);
      const res = await call(login, null, user);
      assert.equal(res.statusCode, 200);
      assert.equal(require('jsonwebtoken').verify(res.body.token, process.env.JWT_SECRET).user_id, 1);
      const { rows } = await query('SELECT phone_number FROM users WHERE user_id = 1');
      assert.equal(rows[0].phone_number, user.phone_number);
    });
    await t.test('vehicle insert returns its generated ID and enforces ownership', async () => {
      const res = await call(addVehicle, 1, { imei_number: '123456789012345', license_plate: 'ABC-1234' });
      assert.equal(res.statusCode, 201);
      assert.equal(res.body.vehicle_id, 1);
      assert.equal((await call(detail, 1, {}, { id: 1 })).statusCode, 200);
      assert.equal((await call(detail, 2, {}, { id: 1 })).statusCode, 404);
    });
    await t.test('GPS history and live-status upserts run on PostgreSQL', async () => {
      // Access the existing TCP handler without starting a network listener.
      const Module = require('module');
      const filename = require.resolve('../tcp/tracker.tcp');
      const mod = new Module(filename, module);
      mod.filename = filename;
      mod.paths = module.paths;
      mod._compile(fs.readFileSync(filename, 'utf8') + '\nmodule.exports.storeGpsData = storeGpsData; module.exports.parseGpsData = parseGpsData; module.exports.parseAlarmType = parseAlarmType;', filename);
      const parsed = mod.exports.parseGpsData(Buffer.from('gps,6.9271,79.8612,45,heading:90,acc on,fuel:75\r\n'), '123456789012345');
      assert.equal(parsed.latitude, 6.9271);
      assert.equal(parsed.longitude, 79.8612);
      assert.equal(parsed.speed, 45);
      assert.equal(parsed.heading, 90);
      assert.equal(parsed.fuel, 75);
      const directional = mod.exports.parseGpsData(Buffer.from('gps,6.9271,N,79.8612,E,60,acc on,fuel:75\r\n'), '123456789012345');
      assert.equal(directional.speed, 60);
      assert.equal(mod.exports.parseGpsData(Buffer.from('gps,6.9,79.8,999,acc on,fuel:75\r\n'), '123456789012345'), null);
      assert.equal(mod.exports.parseAlarmType(Buffer.from('alarm,LOW_BATTERY')), 'LOW_BATTERY');
      assert.equal(mod.exports.parseAlarmType(Buffer.from('alarm,GEOFENCE_EXIT')), 'GEOFENCE_EXIT');
      assert.equal(mod.exports.parseAlarmType(Buffer.from('alarm,POWER_CUT')), 'POWER_CUT');
      const state = { vehicleId: 1, userId: 1 };
      const gps = { latitude: 6.9271, longitude: 79.8612, speed: 40, heading: 90, ignition: true, fuel: 80, timestamp: new Date() };
      await mod.exports.storeGpsData(gps, state);
      await mod.exports.storeGpsData({ ...gps, speed: 50 }, state);
      await mod.exports.storeGpsData({ ...gps, speed: 20, timestamp: new Date(Date.now() - 3600000) }, state, true);
      const { rows } = await query('SELECT speed, online, ignition_status FROM vehicle_status WHERE vehicle_id = 1');
      assert.deepEqual(rows[0], { speed: 50, online: true, ignition_status: true });
      assert.equal((await query('SELECT count(*)::int AS total FROM gps_logs')).rows[0].total, 3);
    });
    await t.test('notification preferences upsert without overwriting other preferences', async () => {
      assert.equal((await call(updateSettings, 1, { key: 'sos_alerts', value: 0 })).statusCode, 200);
      assert.equal((await call(updateSettings, 1, { key: 'overspeed_alerts', value: 0 })).statusCode, 200);
      const { rows } = await query('SELECT sos_alerts, overspeed_alerts FROM user_settings WHERE user_id = 1');
      assert.deepEqual(rows[0], { sos_alerts: false, overspeed_alerts: false });
      assert.equal((await call(updateSettings, 1, { key: 'sos_alerts', value: 'bad' })).statusCode, 400);
    });
    await t.test('alerts persist with push disabled and mark-read is scoped to owner', async () => {
      await processAlert(1, 1, 'SOS', 6.9, 79.8);
      await call(markRead, 2, {}, { id: 1 });
      assert.equal((await query('SELECT is_read FROM alerts WHERE alert_id = 1')).rows[0].is_read, false);
      await call(markRead, 1, {}, { id: 1 });
      assert.equal((await query('SELECT is_read FROM alerts WHERE alert_id = 1')).rows[0].is_read, true);
    });
    await t.test('test notifications are owner-scoped and cannot be spammed', async () => {
      const sendTest = getRoute('../routes/alerts.routes', '/alerts/test', 'post');
      assert.equal((await call(sendTest, 999, { vehicleId: 1 })).statusCode, 404);
      assert.equal((await call(sendTest, 1, { vehicleId: 'invalid' })).statusCode, 400);
      const res = await call(sendTest, 1, { vehicleId: 1 });
      assert.equal(res.statusCode, 200);
      assert.equal(res.body.delivery.status, 'skipped');
      assert.equal((await query('SELECT alert_type FROM alerts WHERE alert_id=$1', [res.body.alertId])).rows[0].alert_type, 'TEST');
      assert.equal((await call(sendTest, 1, { vehicleId: 1 })).statusCode, 429);
    });
    await t.test('Cloudinary URL is persisted and old asset is deleted after save', async () => {
      await query("UPDATE users SET profile_image_public_id = 'profiles/old' WHERE user_id = 1");
      const res = await call(profile, 1, { name: 'Updated', phone: '0771234567' }, {}, { file: { buffer: Buffer.from('fake') } });
      assert.equal(res.statusCode, 200);
      const { rows } = await query('SELECT profile_image, profile_image_public_id FROM users WHERE user_id = 1');
      assert.equal(rows[0].profile_image, 'https://res.cloudinary.com/test/new.jpg');
      assert.equal(rows[0].profile_image_public_id, 'profiles/new');
      assert.deepEqual(deletedImages, ['profiles/old']);
    });
    await t.test('password reset consumes the token exactly once', async () => {
      const token = 'a'.repeat(64);
      await query('UPDATE users SET reset_token = $1, reset_expires = $2 WHERE user_id = 1', [token, Date.now() + 3600000]);
      assert.equal((await call(reset, null, { token, password: 'Changed123!' })).statusCode, 200);
      assert.equal((await call(reset, null, { token, password: 'Changed123!' })).statusCode, 400);
      assert.equal((await call(login, null, { email: 'owner@example.test', password: 'Changed123!' })).statusCode, 200);
    });
    await t.test('device push tokens move between accounts and logout only removes the matching device', async () => {
      const save = getRoute('../routes/expo_token.routes', '/save-token', 'post');
      const remove = getRoute('../routes/expo_token.routes', '/push-token', 'delete');
      const other = (await query("INSERT INTO users(name,email,password_hash) VALUES('Other','other@example.test','unused') RETURNING user_id")).rows[0].user_id;
      const token = 'ExponentPushToken[device-test]';
      assert.equal((await call(save, 1, { expoPushToken: token })).statusCode, 200);
      assert.equal((await call(save, other, { expoPushToken: token })).statusCode, 200);
      assert.equal((await query('SELECT expo_push_token FROM users WHERE user_id=1')).rows[0].expo_push_token, null);
      await call(remove, 1, { expoPushToken: token });
      assert.equal((await query('SELECT expo_push_token FROM users WHERE user_id=$1', [other])).rows[0].expo_push_token, token);
      await call(remove, other, { expoPushToken: token });
      assert.equal((await query('SELECT expo_push_token FROM users WHERE user_id=$1', [other])).rows[0].expo_push_token, null);
    });
    await t.test('Supabase client roles cannot read application password hashes', async () => {
      await database.exec('SET ROLE anon');
      await assert.rejects(query('SELECT password_hash FROM users'), /permission denied/);
      await database.exec('RESET ROLE');
    });
  } finally {
    await database.close();
  }
});
