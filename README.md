# Mitra AI — Personal Android Voice Assistant

Mitra AI is a JavaScript-first Android assistant for a Motorola phone. The current milestone is deliberately **API-free**: it combines Android speech recognition, local command parsing, Android intents, text-to-speech, and on-device history.

## Current build

- **App:** React Native + JavaScript, Expo SDK 58, Expo Router
- **Voice input:** `expo-speech-recognition` using the Android speech-recognition service
- **Voice output:** `expo-speech` using the Android text-to-speech engine
- **Phone actions:** Android intents through `expo-intent-launcher` and React Native Linking
- **Contacts:** `expo-contacts/legacy`, requested only when a contact action is used
- **History and preferences:** AsyncStorage, stored on the phone
- **UI:** Lucide React Native icons, Reanimated 4 + Worklets, Expo Linear Gradient, Haptics

## What is implemented in this API-free milestone

- Hindi and English voice input selection (saved locally)
- Tap-to-talk voice capture; no always-listening wake-word service yet
- Local command understanding for alarms, contact calls, SMS drafts, WhatsApp links, Wi-Fi/Bluetooth settings, help, and a small app-launch allowlist
- Android Clock alarm intent
- Contact lookup after permission
- Call opens the dialer; the user presses Call
- SMS and WhatsApp open a prepared composer/chat; the user presses Send
- Wi-Fi and Bluetooth open Android settings; the app does not silently toggle system radios
- Local activity history with clear-history action
- Dashboard, Tools, Activity, and Settings screens
- GitHub Actions workflow for dependency and Android JavaScript bundle checks

## Platform and safety limits

- This is a **tap-to-talk** first build. A background “Hey Mitra” wake-word service is a separate native Android milestone.
- Android's `ACTION_SET_ALARM` intent accepts a time-of-day and can request the Clock app to create an alarm. It does not provide a one-off calendar date such as “tomorrow”; the current action therefore does not promise an exact date-specific alarm. Confirm the resulting alarm in the Clock app.
- Calls and messages are not silently sent. The relevant phone app opens so the user can review and confirm.
- Android restricts third-party apps from silently enabling/disabling Wi-Fi on modern versions. Mitra opens system settings instead.
- Speech recognition language and offline availability depend on the speech service and language packs installed on the phone.
- A native development build is required for the speech-recognition config plugin. Expo Go is not sufficient for testing the complete voice feature.

## Run on a Motorola Android phone

Requirements: Node.js 22.13+, Android Studio with Android SDK, USB cable, and USB debugging enabled on the phone.

```bash
git clone https://github.com/iGurpeetSingh/Ai-Mobile.git
cd Ai-Mobile
npm install
npx expo install --fix
npx expo-doctor
npx expo prebuild --platform android
npx expo run:android
```

For subsequent Metro sessions:

```bash
npx expo start --dev-client
```

Grant microphone permission when prompted. Contacts permission is requested only when a command needs to find a contact.

## API integration is intentionally postponed

No external AI API is connected in this milestone. Read [API_PLAN.md](./API_PLAN.md) before adding integrations.

**Do not place provider secrets in the Android app or an `EXPO_PUBLIC_*` variable.** OpenRouter and Home Assistant credentials must be kept out of the public mobile bundle.

## Repository layout

- `app/` — navigation and screens
- `src/components/` — reusable UI
- `src/constants/` — design tokens
- `src/data/` — tools and quick-action catalog
- `src/hooks/` — voice assistant state and events
- `src/services/` — local command parsing, device actions, preferences, and history
- `src/config/` — API integration switch (currently disabled)
- `.github/workflows/` — CI bundle checks

## Security

Never commit real API keys, access tokens, contact exports, or personal phone numbers. Request permissions only when a feature needs them. The app is not a replacement for emergency calling or critical alarm hardware.
