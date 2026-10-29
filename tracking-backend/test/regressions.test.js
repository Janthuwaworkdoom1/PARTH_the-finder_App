const { test } = require('node:test');
const assert = require('node:assert/strict');
const dbPath = require.resolve('../config/db');
let queryImpl;
require.cache[dbPath] = { id: dbPath, filename: dbPath, loaded: true, exports: {
  query: (...args) => queryImpl(...args),
  execute: (...args) => queryImpl(...args),
} };
const controller = require('../controllers/vehicle.controller');
const router = require('../routes/user.frogotpassword.routes');
const reset = router.stack.find(layer => layer.route?.path === '/reset-password').route.stack[0].handle;
function response() {
  return { statusCode: 200, status(code) { this.statusCode = code; return this; }, json(data) { this.body = data; return this; } };
}
test('vehicle lookup is limited to the authenticated owner', async () => {
  queryImpl = async (sql, values) => {
    assert.match(sql, /v.user_id = \$2/);
    assert.deepEqual(values, ['9', 42]);
    return { rows: [] };
  };
  const res = response();
  await controller.getVehicleById({ params: { id: '9' }, user: { user_id: 42 } }, res);
  assert.equal(res.statusCode, 404);
});
test('reset rejects malformed tokens before querying the database', async () => {
  queryImpl = () => assert.fail('Database should not be called');
  const res = response();
  await reset({ body: { token: 'bad', password: 'Strong123!' } }, res);
  assert.equal(res.statusCode, 400);
});
test('reset rejects weak passwords', async () => {
  queryImpl = () => assert.fail('Database should not be called');
  const res = response();
  await reset({ body: { token: 'a'.repeat(64), password: 'password' } }, res);
  assert.equal(res.statusCode, 400);
});
test('expired or consumed reset tokens cannot change the password', async () => {
  queryImpl = async (sql) => {
    assert.match(sql, /reset_expires > \$3/);
    assert.match(sql, /reset_token = NULL/);
    return { rowCount: 0 };
  };
  const res = response();
  await reset({ body: { token: 'a'.repeat(64), password: 'Strong123!' } }, res);
  assert.equal(res.statusCode, 400);
});
test('valid reset stores a password hash and consumes the token atomically', async () => {
  queryImpl = async (sql, values) => {
    assert.equal(await require('bcryptjs').compare('Strong123!', values[0]), true);
    assert.equal(values[1], 'a'.repeat(64));
    assert.equal(typeof values[2], 'number');
    assert.match(sql, /reset_expires = NULL/);
    return { rowCount: 1 };
  };
  const res = response();
  await reset({ body: { token: 'a'.repeat(64), password: 'Strong123!' } }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.success, true);
});

test('push acceptance is checked and missing device tokens skip delivery', async () => {
  const { sendPushNotification } = require('../services/notificationService');
  const originalFetch = global.fetch;
  try {
    queryImpl = async () => ({ rows: [] });
    global.fetch = () => assert.fail('No device token means no network request');
    assert.equal((await sendPushNotification(1, {})).status, 'skipped');
    queryImpl = async () => ({ rows: [{ expo_push_token: 'ExponentPushToken[test]' }] });
    global.fetch = async () => ({ ok: true, json: async () => ({ data: { status: 'ok', id: 'ticket-1' } }) });
    assert.deepEqual(await sendPushNotification(1, { title: 'SOS' }), { status: 'accepted', ticketId: 'ticket-1' });
    global.fetch = async () => ({ ok: false, json: async () => ({ errors: [{ message: 'Unauthorized' }] }) });
    await assert.rejects(sendPushNotification(1, {}), /Expo rejected/);
  } finally { global.fetch = originalFetch; }
});

test('stale Expo push tokens are removed without clearing newer tokens', async () => {
  const { sendPushNotification } = require('../services/notificationService');
  const originalFetch = global.fetch;
  let cleared = false;
  try {
    queryImpl = async (sql, values) => {
      if (sql.startsWith('SELECT')) return { rows: [{ expo_push_token: 'ExponentPushToken[old]' }] };
      assert.match(sql, /AND expo_push_token = \$2/);
      assert.deepEqual(values, [1, 'ExponentPushToken[old]']);
      cleared = true;
      return { rowCount: 1 };
    };
    global.fetch = async () => ({ ok: true, json: async () => ({ data: { status: 'error', message: 'Device gone', details: { error: 'DeviceNotRegistered' } } }) });
    await assert.rejects(sendPushNotification(1, {}), /Device gone/);
    assert.equal(cleared, true);
  } finally { global.fetch = originalFetch; }
});
