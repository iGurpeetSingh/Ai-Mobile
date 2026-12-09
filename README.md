# Mitra AI — Personal Android Assistant

Mitra AI is a JavaScript-first Android voice assistant. The first milestone is intentionally **API-free**: it uses the phone's speech-recognition service, local command parsing, Android intents, and on-device text-to-speech. An LLM provider is added only in a later milestone.

## Stack

- Expo SDK 58 / React Native 0.88 / React 19.3
- JavaScript (no TypeScript requirement)
- Expo Router for navigation
- expo-speech-recognition for native speech-to-text
- expo-speech for text-to-speech
- expo-intent-launcher for Android system intents
- expo-contacts for contact lookup
- AsyncStorage for local activity history
- Expo Linear Gradient and Expo Haptics for UI polish

## Current API-free features

- Tap-to-talk Hindi/English voice input
- Local command parser for alarm, call, SMS, WhatsApp, Wi-Fi settings, Bluetooth settings, and selected apps
- Android Clock alarm intent
- Contact lookup after permission
- Call opens the phone dialer; it does not place a call silently
- SMS/WhatsApp opens a pre-filled compose/chat screen; the user sends the message
- Wi-Fi/Bluetooth commands open Android settings; Android restricts third-party apps from silently toggling these radios on modern versions
- Text-to-speech reply
- Local action history

## Important platform limits

- This is a tap-to-talk first build, not an always-listening wake-word service.
- Android's standard SET_ALARM intent sets a clock time, but it does not guarantee a calendar-date-specific "tomorrow" alarm. Verify the alarm in the Clock app.
- A custom background wake-word service, exact one-shot alarm scheduler, direct call permissions, and deeper device controls require additional native Android work and explicit user permissions.
- Speech recognition availability/offline language packs depend on the Android device's installed speech service. No Mitra/OpenRouter API key is required for the first build.

## Run locally

1. Install Node.js 22.13+ and Android Studio with the Android SDK.
2. Clone this repository and run `npm install`.
3. Run `npx expo install --fix` to align Expo modules with SDK 58.
4. Run `npx expo prebuild --platform android`.
5. Connect the Motorola phone with USB debugging enabled, then run `npx expo run:android`.
6. Grant microphone permission when prompted. Grant Contacts only when you use contact-based calling or messaging.

Use `npx expo start --dev-client` after the development build is installed.

## API integration — intentionally postponed

No API key is included or required in the current milestone.

Planned integrations:
1. **OpenRouter API** — optional LLM brain for flexible natural-language understanding. Configure a Free model only; never commit the API key.
2. **Home Assistant REST/WebSocket API** — optional, only when smart lights/switches are available and a Home Assistant instance is configured.
3. **No cloud speech API is planned by default** — speech recognition and TTS use Android services/libraries.

## Project structure

- `app/` — screens and navigation
- `src/components/` — reusable UI components
- `src/services/` — local command parsing and device actions
- `src/store/` — app state and preferences
- `src/constants/` — design tokens

## Security

Never commit API keys, private credentials, contact exports, or personal phone numbers. The app asks for permissions only when a feature needs them.
