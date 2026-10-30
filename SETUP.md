# PARTH local setup: Supabase + Cloudinary

Use Node.js 22.13+ (the local runtime is 22.23). The frontend targets Expo SDK 58 for the current iPhone Expo Go. Backend authentication remains the existing Express/JWT flow; the database is now Supabase PostgreSQL. The phone calls Express, and Express connects to PostgreSQL and Cloudinary. No Supabase service key, database password, or Cloudinary secret belongs in the mobile app.

## Supabase MCP

The project-scoped MCP server is registered for `ppooyvawpnjiuycbvcxe` and OAuth login succeeded. `codex mcp list` verifies the saved connection. Restart/reopen the Codex session if the new tools do not appear under `/mcp`. MCP OAuth authorizes coding tools; it does not supply the app's database connection password.

## Backend environment

Edit `tracking-backend/.env` (templates are in `.env.example`):

- `SUPABASE_URL=https://ppooyvawpnjiuycbvcxe.supabase.co` is the project URL. The current backend connects with `DATABASE_URL`; it does not need a Supabase anon/service key.
- `DATABASE_URL`: copy the PostgreSQL URI from Supabase Dashboard → Connect → Session pooler, including your database password. Use the exact host/region shown there, URL-encode password characters, and enable SSL (for example `?sslmode=verify-full`).
- `DATABASE_SSL_CA_PATH`: the local environment now points to `tracking-backend/certs/supabase-ca.crt`, downloaded from the Supabase certificate bucket and valid until April 2031. This is a public CA certificate, not a secret. Use an absolute file path on your own deployment. TLS certificate verification stays enabled; if setting a custom CA, omit `sslmode`/`sslrootcert` parameters from the URI so node-postgres does not override the explicit SSL configuration.
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`: Cloudinary Console → API keys. These stay on the backend.
- `CLOUDINARY_FOLDER=parth/profiles`: uploaded images folder.
- `JWT_SECRET`: already generated locally. Changing it signs out existing sessions.
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`: SMTP connection and credentials for password reset emails.
- `MAIL_FROM`, `MAIL_FROM_NAME`: verified sender email address and display name.
- `PORT=8082` is HTTP/Socket.IO; `TCP_PORT=5000` is the tracker TCP listener.
- `EXPO_ACCESS_TOKEN`: only needed if Expo enhanced push security is enabled.

From `tracking-backend`:

```bash
npm install
npm run db:check
# Only for a new project without application tables:
npm run db:migrate
# Existing Supabase tables: additive profile/password-reset columns and RLS
npm run db:patch
npm test
npm run dev
```

`db:check` reads the schema without modifying it. `db:migrate` creates the six application tables in a transaction and refuses to run if any already exist; it never drops existing tables. Review `migrations/001_initial.sql` when using an existing database. RLS is enabled and public client roles are denied table access because this app authenticates through Express. Use the trusted backend database role for the connection.

The migrations use native PostgreSQL boolean flags. Telemetry numeric values are decoded as JSON numbers for React Native maps. It does not migrate data from the old MySQL database.

## iPhone on the same Wi-Fi

`tracking-frontend/.env` currently contains:

```dotenv
EXPO_PUBLIC_SERVER_URL=http://10.48.36.238:8082
```

This is the laptop's Wi-Fi address detected during setup. Update it if DHCP changes it. For Android emulator use `http://10.0.2.2:8082`. The phone must be able to reach the laptop on port 8082; Wi-Fi client isolation, VPNs or firewall rules can prevent that even on the same network.

From `tracking-frontend`:

```bash
npm install
npm start -- --go --clear
```

Scan the QR code in Expo Go. Verify the API first by opening `http://10.48.36.238:8082/` in iPhone Safari after the backend starts. API calls, Socket.IO, and legacy local profile image URLs use the shared setting. New images use their Cloudinary HTTPS URL directly.

## Notifications

The existing implementation uses Expo push tokens and the Expo Push Service. An unused `firebase-admin` dependency alone does not initialize Firebase messaging. iOS notifications use APNs; Android uses FCM through Expo.

- Expo Go / SDK 58: remote push registration is skipped. While the app is open and connected, Socket.IO shows in-app vehicle alert dialogs and refreshes the alerts list. This does not deliver notifications when the app is closed/backgrounded.
- Development/production build: Expo notification registration is enabled. The project includes the `expo-notifications` plugin and an EAS development build profile. Install the development client with `npx expo install expo-dev-client`, confirm ownership/access to the EAS project in `app.json`, then build with `eas build --platform ios --profile development`. Configure Apple/APNs credentials through EAS for iPhone. Android builds additionally need Firebase FCM v1 credentials.
- Backend saves alert history even if push is disabled, sends per-user live events, checks push preferences, validates Expo acceptance tickets, and clears stale device tokens. Expo acceptance is not proof of device delivery; diagnose actual delivery with Expo push receipts/device logs.
- Overspeed alerts use the same pipeline as device alarm packets, with a one-minute per-connection cooldown.

Password reset emails open the backend `/reset-password` browser page using `PUBLIC_BASE_URL`. This works independently of Expo Go or installed app deep links.

## Checks

`npm test` in the backend covers password reset/ownership regressions plus the schema and API queries running against a local PostgreSQL engine (PGlite). Cloudinary calls are stubbed in those tests. They do not establish connectivity to the live Supabase project, validate real Cloudinary credentials, or verify delivery to an iPhone.

The `.env` files are Git-ignored; the previously tracked backend file was removed from the index while retaining the local file. Use new credentials because old values may still exist in Git history.

## Expo SDK upgrade

The frontend now uses Expo SDK 58, React Native 0.88 and React 19.3. Stop any SDK 54 Metro process with Ctrl+C, restart from `tracking-frontend` using `npm start -- --go --clear`, then scan the new QR code. Anonymous Expo Go testing is supported; the CLI account login prompt is optional. SDK 58 uses Expo Router drawer exports and Reanimated Swipeable instead of the older navigation/swipe imports.

## Appearance and profile photos

Settings → Appearance supports System, Light and Dark. The preference is stored on the device and survives app restarts and Clear Cache. Navigation, login forms, dashboard, profile, alerts and vehicle cards use the same palette; native map appearance follows the selected theme.

Profile uploads use `expo-file-system` File objects as multipart parts, as required by SDK 58 fetch. `npm test` inside `tracking-frontend` verifies the actual Expo multipart converter accepts the upload shape. Expo Go skips remote notification imports and keeps live in-app alerts; development builds enable remote notification registration.

## Live tracker simulator

From the repository root, run:

```bash
node test/live-tracker.simulator.js --plate PNC-1266
```

The simulator looks up the registered vehicle IMEI in the backend database, connects to local TCP_PORT (5000), waits for the login ACK, then sends a GPS sample every second. It follows an approximate Colombo-to-Galle coastal route at 20× simulation time, with simulated speed, ignition and fuel, and stops on arrival. Add `--time-scale 1` for real-time travel. These samples are written to the real vehicle history. Ctrl+C stops it; `--duration 60` limits it to 60 seconds. Only run one simulator per registered tracker at a time.

## Notification testing (Android target)

Settings → Notification Preferences → Send test notification creates a clearly labelled TEST alert for your registered vehicle. The test is limited to one per user every 30 seconds. It is saved in alert history and sent through the same authenticated live/push pipeline as tracker alarms. Individual alarm toggles control real alarms; an explicit TEST request is always enabled.

Expo Go can show a local banner/sound when the live socket event arrives while the app is open. Allow notification permission when requested. This is not background remote push; an installed Android build is required for that. Tap a notification to open Alerts. Notifications may be silenced by the phone's Focus/Do Not Disturb settings.

The EAS account is already signed in, and the linked project has an existing Android FCM v1 credential for Firebase project `vehicle-tracker-notification`, plus an Android signing keystore. Do not create a new Firebase project unless you also intend to replace its matching EAS FCM credential.

For the Android build:

1. From that Firebase project's Android app `com.chathuranga_jayathu.trackingfrontend`, download `google-services.json` and save it in `tracking-frontend`.
2. Run `npm run android:push:check` there. It validates the Android package and Firebase project. The private service-account key stays in EAS; it is not included in the mobile app.
3. Build an installable test APK with `npx eas-cli build --platform android --profile preview`. Install it on the Android phone, log in, allow notifications, and press Send test notification.
4. Put the installed app in the background and send a test alert from another logged-in device or from the backend. Do not use Android's Force stop command as a normal background test.

Development/preview build profiles use the current laptop API URL `http://10.48.36.238:8082`, and allow cleartext HTTP only for these local tests. Both phones and the laptop must be on the same Wi-Fi. A production build needs a reachable HTTPS backend URL. Firebase client config is included in the EAS archive via `.easignore`; local `.env` files and private service-account keys are excluded.

Push tokens are registered only in installed builds, reassigned to the current account on login, and removed from the matching device on logout. Expo acceptance is logged as acceptance, not confirmed phone delivery.

### Android Expo Go channel compatibility

Runtime detection uses Expo's native `isRunningInExpoGo()` helper, matching expo-notifications itself. Android Expo Go uses the host's built-in notification channel; the app does not call custom channel creation there. Installed Android builds attempt the high-importance channel and use the system channel for local notifications if channel creation fails. Channel initialization no longer blocks notification permission requests. Local scheduling failures return control to the in-app alert fallback.
# Android Firebase configuration in EAS builds

EAS uses the Git repository root when archiving this monorepo. Keep the root
`.easignore`: it includes `tracking-frontend/google-services.json` while excluding
environment files and private service-account keys. The frontend-only ignore
file does not control this archive. Android cloud builds fail if the Firebase
client file is missing instead of silently producing an APK without push support.

After changing native Firebase configuration, rebuild and install the new APK:

```bash
cd tracking-frontend
npx eas-cli@latest build --platform android --profile preview --clear-cache
```

Log in, allow notifications, and use Notification Settings → Send test notification.
Receiving a notification on the device is required to verify delivery.


Password recovery emails open the backend `/reset-password` browser page. Set `PUBLIC_BASE_URL` in `tracking-backend/.env` to the backend URL reachable from the email recipient (your PC LAN IP for local phone testing, or the public HTTPS backend URL in production). Restart the backend after changing it. No Expo web server is required.

## Docker deployment

See [tracking-backend/DEPLOY.md](tracking-backend/DEPLOY.md) for image build commands and Render settings. Render supports the HTTP API and Socket.IO but does not expose the raw TCP tracker port publicly; complete physical-device tracking requires a TCP-capable host or gateway. Free Render services also block the SMTP ports used by the current password-reset email sender.
