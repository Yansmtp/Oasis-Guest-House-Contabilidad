# Oasis Guest House mobile

Expo and React Native app for Android and iOS. It uses the existing NestJS API, so inventory and movements stay in the same database as the web app.

## Run locally

1. Copy `.env.example` to `.env`.
2. Set `EXPO_PUBLIC_API_URL` to the deployed API base URL ending in `/api`.
   For a physical phone on a local network, use the computer's LAN IP instead of `localhost`.
3. From this directory, run `npm install` and `npm run start`.
4. Scan the QR code with Expo Go on a device. For an emulator, press `a` for Android or `i` for the iOS Simulator (macOS only).

The API base URL is bundled into the app and is not a secret. Do not put credentials or private keys in `EXPO_PUBLIC_` variables. User JWTs are stored with Expo SecureStore on the device.

## Current MVP

- Sign in with an existing web account.
- Browse and search active products and current stock.
- Administrators and warehouse users can create products.
- Review recent movements.
- Submit an entry or exit with product details, supplier or cost center, and the accounting counterpart when required.
- Non-admin submissions remain pending approval, matching the API's existing workflow.

This first version requires a network connection. It intentionally includes only inventory and movement workflows; client, cost center, report, accounting, company, and user administration remain in the web application. Offline writes, barcode scanning, store signing, and publishing are not configured yet. iOS simulator builds require macOS; cloud iOS builds can be configured later through Expo's build service.

## Build APK and IPA

The `preview` profile creates an APK for Android and an IPA for iOS that can be distributed internally:

```bash
npm run build:android
npm run build:ios
# Or both platforms:
npm run build:all
```

The first iOS build requires signing in to an Apple Developer account and a registered device for internal distribution. EAS stores the generated signing credentials securely. The resulting files are available from the build page and the EAS CLI.
