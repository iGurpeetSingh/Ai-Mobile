# Mitra AI — Personal Android Voice Assistant

Mitra AI is a Hindi/English Android voice assistant built with React Native and Expo. Version 0.3.1 connects local phone commands to a private Vercel backend for OpenRouter AI replies and Home Assistant connection diagnostics.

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
- Tap-to-talk voice capture
- Hands-free **in-app** wake phrase mode on Android 13+: say “Hey Mitra” / “Mitra” followed by a command, or say the wake phrase and then the command
- Blue fluid animated voice orb based on the supplied six-blob loader concept; it appears while Mitra is awake and hides again after the command
- A single Start Mitra / Stop Mitra control checks the microphone permission, starts/stops the in-app listener, and reports AI/Home Assistant connection status
- Local command understanding for alarms, countdown timers (Hindi/English durations and Devanagari digits), contact calls, SMS drafts, WhatsApp links, Wi-Fi/Bluetooth settings, help, and a small app-launch allowlist
- Local commands run first; unknown questions fall back to OpenRouter
- AI responses are spoken using Android text-to-speech
- Settings includes a **Test API Connections** action for OpenRouter, Home Assistant, and the Mitra Vercel backend
- Home Assistant connection is checked through its authenticated `GET /api/` endpoint
- Local activity history with clear-history action
- Dashboard, Tools, Activity, and Settings screens

## Important wake-word boundary

The Start control currently runs continuous speech recognition while Mitra is active in the foreground app. It is **not yet a guaranteed screen-off / lock-screen / other-app background wake-word service**. That requires a native Android microphone foreground service, its persistent notification, battery behavior handling, and an overlay/voice-interaction design. Android versions 14+ also enforce while-in-use microphone and foreground-service start restrictions. Do not describe this build as an always-listening Siri replacement until that native service is implemented and tested on the target phone.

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
- Calls and messages are not silently sent. The relevant phone app opens so the user can review and confirm.
- Android restricts third-party apps from silently enabling/disabling Wi-Fi on modern versions. Mitra opens system settings instead.
- Android's `ACTION_SET_ALARM` intent accepts a time-of-day and can request the Clock app to create an alarm. Confirm the resulting alarm in the Clock app.
- Timer commands use Android's `ACTION_SET_TIMER` intent; confirm that the Clock app accepted the countdown.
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
- `src/services/` — local phone actions, command parsing, backend client, preferences, wake phrase parsing, and history
- `.github/workflows/` — CI and Android release APK build
