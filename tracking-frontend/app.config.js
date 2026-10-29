const fs = require('fs');
const path = require('path');

module.exports = ({ config }) => {
  const googleServices = process.env.GOOGLE_SERVICES_JSON || './google-services.json';
  const hasGoogleServices = fs.existsSync(path.resolve(__dirname, googleServices));
  if (!hasGoogleServices && (process.env.GOOGLE_SERVICES_JSON || process.env.EAS_BUILD_PLATFORM === 'android')) {
    throw new Error('Android Firebase configuration is missing. Include tracking-frontend/google-services.json in the EAS archive or set GOOGLE_SERVICES_JSON to an existing file.');
  }
  const allowLocalHttp = process.env.EAS_BUILD_PROFILE !== 'production' &&
    (process.env.EXPO_PUBLIC_SERVER_URL || '').startsWith('http://');
  return {
    ...config,
    plugins: [...(config.plugins || []), ['expo-build-properties', {
      android: {
        usesCleartextTraffic: allowLocalHttp,
        // SDK 58 enables R8 for release builds. WorkManager/Room instantiate
        // these constructors through reflection, so R8 must preserve them.
        // https://github.com/expo/expo/issues/52173
        extraProguardRules: [
          '-keep class * extends androidx.room.RoomDatabase { <init>(); }',
          '-keep class * extends androidx.work.InputMerger { <init>(); }',
        ].join('\n'),
      },
    }]],
    android: { ...config.android,
      ...(hasGoogleServices ? { googleServicesFile: googleServices } : {}),
    },
  };
};
