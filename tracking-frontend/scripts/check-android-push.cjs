const fs = require('fs');
const path = require('path');
const projectDir = path.dirname(require.resolve('../package.json'));
const { getConfig } = require('@expo/config');
const { exp } = getConfig(projectDir);
const file = exp.android?.googleServicesFile && path.resolve(projectDir, exp.android.googleServicesFile);
if (!file || !fs.existsSync(file)) {
  console.error('Save Firebase google-services.json in tracking-frontend, or set GOOGLE_SERVICES_JSON to its path.');
  process.exitCode = 1;
} else {
  const firebase = JSON.parse(fs.readFileSync(file, 'utf8'));
  const matching = firebase.client?.some(client => client.client_info?.android_client_info?.package_name === exp.android.package);
  if (!matching) {
    console.error('Firebase Android package does not match app.json android.package.');
    process.exitCode = 1;
  } else if (firebase.project_info?.project_id !== 'vehicle-tracker-notification') {
    console.error('Firebase config project does not match the existing EAS FCM v1 project (vehicle-tracker-notification).');
    process.exitCode = 1;
  } else {
    console.log('Android Firebase app configuration matches the app package.');
    console.log('Also configure this Firebase project\'s FCM v1 service-account key in EAS Credentials before testing remote push.');
  }
}
