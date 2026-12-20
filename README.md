# Shadow Monarch Android App (Expo starter)

A dark, blue-accented personal progression tracker for Android. It stores activity logs locally on the device using AsyncStorage.

## Included
- Hunter rank, character level and total XP dashboard
- Daily quest logging for UPSC, Data Analytics, revision, workouts, walking/cardio and Namaz
- Weekly minimum progress
- Monthly and yearly summaries
- Activity history and delete/reset controls
- Local-only storage (no account, no cloud sync)

## Run it on your Android phone

You need a computer with Node.js installed and an Android phone.

1. Install Node.js LTS from the official Node.js website.
2. Extract this ZIP.
3. Open a terminal in the extracted `ShadowMonarchAndroid` folder.
4. Run:

   ```bash
   npm install
   npx expo start
   ```

5. Install **Expo Go** on your Android phone.
6. Make sure your phone and computer are on the same Wi-Fi network.
7. Scan the QR code shown in the terminal/browser with Expo Go.

## Build an installable APK

For a standalone Android APK, Expo's EAS Build can build the project in the cloud:

1. Create an Expo account and install EAS CLI: `npm install -g eas-cli`
2. Run `eas login`
3. Run `eas build:configure`
4. Choose an Android APK build profile when prompted, then run `eas build -p android --profile preview`.

You may need an `eas.json` file with:

```json
{
  "build": {
    "preview": {
      "android": {
        "buildType": "apk"
      }
    }
  }
}
```

## Link this repository to Expo/EAS

This repository is designed to be linked manually to an existing Expo account and EAS project.

1. On [Expo](https://expo.dev), open **Projects** and choose **Create project** or connect an existing project.
2. Authorize GitHub access when Expo asks you to connect a repository.
3. Select this private repository: `tasink12389-lang/shadow-monarch-android`.
4. Select the `main` branch and confirm the project root is this repository root.
5. Link the repository without sharing Expo credentials or tokens. The repository should not contain `eas.json` credentials or keystores.

To build from this computer:

```powershell
npx.cmd eas-cli login
npx.cmd eas-cli init
npx.cmd eas-cli build --platform android --profile preview --non-interactive
```

For Expo Go preview, run `npx.cmd expo start` and scan the QR code with Expo Go. Expo Go preview is separate from an EAS APK build.

## Important scoring notes
- UPSC and Data Analytics: 20 XP per hour
- Revision: 10 XP per 30-minute session
- Workout: 25 XP per session
- Walking/cardio: 10 XP per session
- Namaz: 10 XP per prayer logged

This starter uses positive XP only. It intentionally does not automatically punish missed prayers or missed tasks. Genuine disruptions should be handled with flexibility rather than shame. If you want to add optional penalties later, they should be manually applied and capped.

## Current limitations
- No cloud sync; data remains on this device and may be lost if app data is cleared or the app is uninstalled.
- Weekly/monthly/yearly reports use calendar dates on the phone.
- This is a starter project, not yet a Play Store release.
