/**
 * Public API routing only. Provider credentials live in Vercel server-side
 * environment variables and are never bundled into the Android application.
 */
export const apiConfig = {
  backendUrl: "https://ai-mobile-puce.vercel.app/api",
  llmEnabled: true,
  homeAssistantEnabled: true,
  provider: "OpenRouter",
  model: "openrouter/free"
};
