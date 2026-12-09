# Mitra AI — API and integration plan

The goal is to keep Mitra useful at **₹0 software/API cost** wherever possible. Free tiers have limits and can change; no free cloud service is guaranteed to be unlimited.

## 1. No API key required for the current phone tools

| Capability | Implementation | Key needed? |
|---|---|---|
| Speech-to-text | Android speech service via `expo-speech-recognition` | No Mitra API key |
| Text-to-speech | Android TTS via `expo-speech` | No Mitra API key |
| Alarm | Android Clock intent | No |
| Call | Contacts provider + dialer intent | No |
| SMS draft | SMS composer deep link | No |
| WhatsApp draft | `wa.me` deep link | No |
| Open supported apps | Android intent | No |
| Wi-Fi/Bluetooth settings | Android settings intents | No |
| Local history/preferences | AsyncStorage | No |

Speech recognition may use the speech service configured on the phone. Internet use and offline language support depend on that service and installed language packs.

## 2. Optional LLM brain — OpenRouter (later)

**Purpose:** improve flexible Hindi/English understanding and map natural speech to structured tool calls.

- Provider: OpenRouter
- Integration: private backend endpoint (planned Python/FastAPI service)
- Credential: `OPENROUTER_API_KEY` on the backend only
- Model: start with `openrouter/free`, with no paid fallback
- Failure behavior: if the free model is rate-limited or unavailable, local commands continue to work and the UI reports that AI understanding is temporarily unavailable

Do not put the key in the Android app, in source code, or in an `EXPO_PUBLIC_*` variable. Mobile-bundled secrets can be extracted.

Alternative: Google Gemini API free tier can be evaluated later, but we do not need both providers in the first integration.

## 3. Optional smart-home connection — Home Assistant (later)

Required only when a Home Assistant instance and compatible smart bulb/switch already exist.

- API: Home Assistant REST or WebSocket API
- Connection: local network where possible
- Credential: a Home Assistant long-lived access token, stored securely
- Actions: allowlisted lights/switches only; confirm sensitive actions and report device state after the action

The software is free/open source, but the smart bulb/switch itself may require hardware purchase. No smart-home hardware is assumed in this repository.

## 4. Optional wake-word mode (later)

The current build is tap-to-talk. A true background phrase such as “Hey Mitra” needs a dedicated on-device wake-word engine and Android foreground-service/native integration. Prefer an on-device/open model to avoid a paid streaming speech API. This is not enabled in the current milestone.

## 5. Services intentionally not added

- Supabase: not needed for a single-user, local-first assistant at this stage
- Paid speech APIs such as hosted transcription/voice generation: not needed for first build
- WhatsApp Business API: not needed for opening a user's own WhatsApp compose/chat screen
- Direct SMS sending: not added; Android opens the compose screen and the user sends
- Direct call placement: not added; Android opens the dialer and the user confirms

## Build order

1. Validate and test the API-free Android build on the Motorola phone.
2. Add a private Python/FastAPI proxy for OpenRouter, preserving local command fallback.
3. Add Home Assistant only after smart-home hardware and local connectivity are confirmed.
4. Add a local wake-word service only after battery, privacy, and foreground-service behavior are tested.
