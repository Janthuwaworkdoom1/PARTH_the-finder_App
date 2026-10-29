const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ts = require('typescript');
const root = path.dirname(require.resolve('../package.json'));
function load(file, imports) {
  const source = fs.readFileSync(path.join(root, file), 'utf8');
  const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const exports = {};
  vm.runInNewContext(code, { exports, require: key => imports[key], console });
  return exports;
}
function device({ go = true, platform = 'ios', granted = true, canAskAgain = true, channelFails = false, scheduleFails = false, reportedEnvironment } = {}) {
  const calls = { requested: 0, scheduled: [], channels: [], channelAttempts: 0, tokens: 0, imported: 0 };
  const notifications = {
    setNotificationHandler: value => { calls.handler = value; },
    setNotificationChannelAsync: async (id, options) => {
      calls.channelAttempts++;
      if (channelFails) throw new Error('Native channel NullPointerException');
      calls.channels.push({ id, options });
      return { id, ...options };
    }, AndroidImportance: { HIGH: 6 },
    getPermissionsAsync: async () => ({ granted, status: granted ? 'granted' : 'denied', canAskAgain }),
    requestPermissionsAsync: async () => { calls.requested++; return { granted: true, status: 'granted', canAskAgain: true }; },
    scheduleNotificationAsync: async request => { if (scheduleFails) throw new Error('Native scheduling failed'); calls.scheduled.push(request); return request.identifier; },
    getExpoPushTokenAsync: async options => { calls.tokens++; calls.projectId = options.projectId; return { data: 'ExponentPushToken[test]' }; },
  };
  const constants = { __esModule: true, default: { executionEnvironment: reportedEnvironment || (go ? 'storeClient' : 'standalone'), easConfig: { projectId: 'project-test' } } };
  const helpers = load('src/notifications/deviceNotifications.js', { 'expo': { isRunningInExpoGo: () => go }, 'expo-constants': constants, 'react-native': { Platform: { OS: platform } }, 'expo-notifications': notifications });
  const registration = load('src/hooks/usePushNotifications.js', { 'expo-constants': constants, '../notifications/deviceNotifications': helpers });
  return { calls, helpers, registration };
}
test('Expo Go registers local notifications without requesting a remote push token', async () => {
  const { calls, helpers, registration } = device();
  assert.equal(await registration.registerForPushNotificationsAsync(), null);
  assert.equal(calls.tokens, 0);
  assert.equal(await helpers.presentLocalVehicleAlert({ alertId: 12, vehicleid: 4, title: 'Test', body: 'Message' }), true);
  assert.equal(calls.scheduled.length, 1);
  assert.equal(calls.scheduled[0].identifier, 'vehicle-alert-12');
  assert.equal(calls.scheduled[0].content.sound, 'default');
  assert.equal(calls.scheduled[0].content.data.vehicleid, 4);
  const handler = await calls.handler.handleNotification();
  assert.equal(handler.shouldShowBanner, true);
  assert.equal(handler.shouldPlaySound, true);
});
test('denied permissions do not schedule notifications or repeatedly request permission', async () => {
  const { calls, helpers, registration } = device({ granted: false, canAskAgain: false });
  assert.equal(await registration.registerForPushNotificationsAsync(), null);
  assert.equal(await helpers.presentLocalVehicleAlert({ alertId: 12 }), false);
  assert.equal(calls.requested, 0);
  assert.equal(calls.scheduled.length, 0);
});
test('installed Android build registers its Expo token using the linked EAS project', async () => {
  const { calls, registration } = device({ go: false, platform: 'android', granted: false });
  assert.equal(await registration.registerForPushNotificationsAsync(), 'ExponentPushToken[test]');
  assert.equal(calls.requested, 1);
  assert.equal(calls.projectId, 'project-test');
});

test('installed Android local alerts use a successfully created high-importance channel', async () => {
  const { calls, helpers } = device({ go: false, platform: 'android' });
  const permission = await helpers.ensureNotificationPermission(true);
  assert.equal(permission.granted, true);
  await helpers.presentLocalVehicleAlert({ alertId: 13, vehicleid: 4, title: 'Test', body: 'Message' });
  assert.equal(calls.channels.length, 1);
  assert.equal(calls.channels[0].id, 'default');
  assert.equal(calls.channels[0].options.importance, 6);
  assert.equal(Object.hasOwn(calls.channels[0].options, 'sound'), false);
  assert.equal(calls.scheduled[0].trigger.channelId, 'default');
  assert.equal(calls.scheduled[0].content.sound, 'default');
  assert.equal(calls.tokens, 0);
});

test('Android Expo Go never invokes custom channel creation, even if Constants reports bare', async () => {
  const { calls, helpers, registration } = device({ platform: 'android', go: true, reportedEnvironment: 'bare', channelFails: true });
  assert.equal(helpers.isExpoGo, true);
  assert.equal(await registration.registerForPushNotificationsAsync(), null);
  assert.equal(calls.channelAttempts, 0);
  assert.equal(calls.tokens, 0);
  assert.equal(await helpers.presentLocalVehicleAlert({ alertId: 14, body: 'Test' }), true);
  assert.equal(calls.scheduled[0].trigger, null);
});
test('native channel creation failure does not block permissions or system-channel local alerts', async () => {
  const { calls, helpers } = device({ go: false, platform: 'android', channelFails: true });
  assert.equal((await helpers.ensureNotificationPermission(true)).granted, true);
  assert.equal(await helpers.presentLocalVehicleAlert({ alertId: 15, body: 'Test' }), true);
  assert.equal(calls.channelAttempts, 1);
  assert.equal(calls.scheduled[0].trigger, null);
});
test('native scheduling failure allows the caller to use the in-app fallback', async () => {
  const { helpers } = device({ platform: 'android', scheduleFails: true });
  assert.equal(await helpers.presentLocalVehicleAlert({ alertId: 16, body: 'Test' }), false);
});
