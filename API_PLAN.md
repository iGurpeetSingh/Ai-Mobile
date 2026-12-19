# Mitra AI — API and integration plan

The goal is to keep Mitra useful at low or zero API cost where possible. Provider free tiers have quotas and availability limits; no free cloud service is guaranteed to be unlimited.

## 1. Local phone tools (implemented)

| Capability | Implementation | Key needed? |
|---|---|---|
| Speech-to-text | Android speech service via `expo-speech-recognition` | No Mitra key |
| Text-to-speech | Android TTS via `expo-speech` | No Mitra key |
| Alarm | Android Clock intent | No |
| Call | Contacts provider + ACTION_CALL with dialer fallback | No |
| SMS draft | SMS composer deep link | No |
| WhatsApp draft | `wa.me` deep link | No |
| Open supported apps | Android intent | No |
| Wi-Fi/Bluetooth settings | Android settings intents | No |
| Local history/preferences | AsyncStorage | No |

Speech recognition language and offline availability depend on the speech service and language packs installed on the phone.

## 2. OpenRouter AI brain (implemented)

- **Purpose:** answer natural-language questions that the local command parser does not understand.
- **Provider:** OpenRouter.
- **Model:** `openrouter/free` by default; overridden only by server-side `OPENROUTER_MODEL`.
- **Endpoint:** `POST /api/assistant` (Vercel Node.js Function).
- **Credential:** `OPENROUTER_API_KEY`, stored only in Vercel.
- **Failure behavior:** local phone commands continue working if the model is unavailable or rate-limited. The app reports the error rather than claiming an action was completed.

OpenRouter's chat-completions endpoint is OpenAI-compatible. Free-model availability, routing, and limits are controlled by OpenRouter and the selected provider.

## 3. Home Assistant connection (health check implemented)

- **API:** Home Assistant REST API, `GET /api/`.
- **Endpoint:** `GET /api/health?probe=1` (Vercel server-side function).
- **Credentials:** `HOME_ASSISTANT_URL` and `HOME_ASSISTANT_TOKEN`, stored only in Vercel as encrypted/sensitive variables.
- **Current behavior:** the backend tests that the HTTPS tunnel is reachable and the Home Assistant token is accepted. It returns only a connected/not-connected status. It does not return device names, states, or token contents.
- **Not enabled yet:** listing or controlling smart-home entities. Those actions need authenticated device pairing, entity authorization, and a confirmation step before a real device can be changed.

A Cloudflare Quick Tunnel URL is temporary. Keep the Cloudflared process and Home Assistant VM running during tests. For a durable URL, use a named Cloudflare Tunnel and a domain whose DNS is managed by Cloudflare.

## 4. Security

- Never put OpenRouter or Home Assistant secrets in Android source, the APK, Git history, or `EXPO_PUBLIC_*` variables.
- The app contains only the public Vercel API base URL.
- The serverless health endpoint never returns the credentials.
- The assistant endpoint validates input, limits output, and uses a best-effort per-instance request throttle. Add durable user authentication and centralized rate limiting before public release.
- Home Assistant's long-lived access token grants broad account access; rotate it if exposed.

## 5. Wake-word / background assistant (not implemented)

The current app is tap-to-talk. A background phrase such as “Hey Mitra” needs an on-device wake-word engine and Android foreground-service/native integration, plus microphone notification, battery, and restart behavior testing. It is not enabled in this build.

## Build order

1. Connect OpenRouter fallback and Home Assistant health diagnostics (current branch).
2. Verify the Vercel deployment and run the Settings connection test on the phone.
3. Implement secure device pairing and allowlisted Home Assistant entity actions with confirmation.
4. Add the supplied custom 3D orb animation when the user provides its animation assets.
5. Design and test the native Android foreground wake-word service.
