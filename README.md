# Mitra AI — Personal Android Voice Assistant

Mitra AI is a Hindi/English Android voice assistant built with React Native and Expo. Version 0.2.0 connects local phone commands to a private Vercel backend for OpenRouter AI replies and Home Assistant connection diagnostics.

## Current build

- **App:** React Native + JavaScript, Expo SDK 58, Expo Router
- **Voice input:** `expo-speech-recognition` using Android speech recognition
- **Voice output:** `expo-speech` using Android text-to-speech
- **Phone actions:** Android intents through `expo-intent-launcher` and React Native Linking
- **AI fallback:** OpenRouter `openrouter/free` through a Vercel server-side function
- **Home Assistant:** server-side authenticated health check; the long-lived token never enters the mobile bundle
- **History and preferences:** AsyncStorage, stored on the phone
- **UI:** Lucide React Native icons, Reanimated 4 + Worklets, Expo Linear Gradient, Haptics

## Implemented features

- Hindi and English voice input selection (saved locally)
- Tap-to-talk voice capture; no always-listening wake-word service yet
- Local command understanding for alarms, contact calls, SMS drafts, WhatsApp links, Wi-Fi/Bluetooth settings, help, and a small app-launch allowlist
- Local commands run first; unknown questions fall back to OpenRouter
- AI responses are spoken using Android text-to-speech
- Settings includes a **Test API Connections** action for OpenRouter, Home Assistant, and the Mitra Vercel backend
- Home Assistant connection is checked through its authenticated `GET /api/` endpoint
- Local activity history with clear-history action
- Dashboard, Tools, Activity, and Settings screens

## Vercel API routes

The repository root contains Vercel Node.js functions:

- `POST /api/assistant` — validates a short text prompt and sends it to OpenRouter. API credentials stay server-side. The free-model router is used by default.
- `GET /api/health?probe=1` — checks the OpenRouter key with a small request and tests Home Assistant authentication. The response contains only connection states; it never returns tokens or entity data.

The Android app calls the stable project URL configured in `src/config/api.js`. Provider keys are not embedded in the APK.

## Required Vercel environment variables

Set these in the `ai-mobile` Vercel project's Production, Preview, and Development environments:

| Variable | Purpose |
|---|---|
| `OPENROUTER_API_KEY` | Secret OpenRouter API key |
| `OPENROUTER_MODEL` | Optional; defaults to `openrouter/free` |
| `HOME_ASSISTANT_URL` | HTTPS base URL for the Home Assistant instance |
| `HOME_ASSISTANT_TOKEN` | Sensitive long-lived Home Assistant token |

Use Vercel's sensitive/encrypted type for both credentials. Never add real credentials to this repository, an `EXPO_PUBLIC_*` variable, app settings, or a mobile build.

For a temporary Cloudflare Quick Tunnel, keep the Windows tunnel process and Home Assistant VM running. Quick Tunnel URLs are temporary and may change after the process restarts; update `HOME_ASSISTANT_URL` in Vercel when it changes, then redeploy.

## Security and feature boundaries

- Provider credentials are accessed only by server-side Vercel functions.
- The assistant endpoint accepts at most 1,200 characters, limits output tokens, and applies a per-instance request throttle. Before public distribution, add durable per-user authentication and centralized rate limiting.
- Home Assistant is currently health-checked only. Remote entity listing/control is deliberately not enabled until a secure device-pairing and authorization flow is implemented. The Home Assistant token has broad account permissions and must remain private.
- This is a **tap-to-talk** build. A background “Hey Mitra” wake-word service needs a separate on-device wake-word engine and Android foreground-service/native integration.
- SMS and WhatsApp stay in draft mode. Android calls use the Phone permission.

### Voice calls on Android

Install the new native build, open Home and tap the microphone. Try “सुमित को कॉल करो”, “Sumit ko call karo” or “Call Sumit”. You can also tap Voice Call and enter a name or a 7–15 digit number. Use the voice language in Settings that matches your saved contact names.

Contacts are searched on the device. A single exact match or valid number starts a three-second countdown with Cancel. Multiple matches, multiple phone numbers and approximate Hindi/Latin matches require tapping the intended number. Denying Phone permission leaves a manual dialer option. Leaving the app during countdown cancels it. This is foreground tap-to-talk, not background wake-word detection. Android may require SIM selection. The Android speech service may use a network connection. Activity stores command text locally. No calling credentials or telephony server are required.
- Android restricts third-party apps from silently enabling/disabling Wi-Fi on modern versions. Mitra opens system settings instead.
- Android's `ACTION_SET_ALARM` intent accepts a time-of-day and can request the Clock app to create an alarm. Confirm the resulting alarm in the Clock app.
- OpenRouter free models have provider-side rate limits and availability can vary. If remote AI is unavailable, local phone commands continue to work.

## Run on Android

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

## Tests

```bash
npm run test:commands
node --check api/assistant.js
node --check api/health.js
```

GitHub Actions runs parser tests, backend endpoint tests, Expo checks, Android bundle export, native prebuild, and release APK build.

## Repository layout

- `api/` — Vercel server-side functions
- `app/` — navigation and screens
- `src/components/` — reusable UI
- `src/config/` — public backend base URL only; no secrets
- `src/hooks/` — voice assistant state and events
- `src/services/` — local phone actions, command parsing, backend client, preferences, and history
- `.github/workflows/` — CI and Android release APK build
