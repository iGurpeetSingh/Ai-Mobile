import { apiConfig } from "../config/api";

async function requestJson(path, options = {}) {
  if (!apiConfig.backendUrl) throw new Error("Mitra backend URL configure नहीं है।");

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30_000);
  try {
    const response = await fetch(`${apiConfig.backendUrl}${path}`, {
      ...options,
      headers: {
        Accept: "application/json",
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...options.headers
      },
      signal: controller.signal
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok || body?.ok === false) {
      throw new Error(body?.error || "Mitra backend से जवाब नहीं मिला।");
    }
    return body;
  } catch (error) {
    if (error?.name === "AbortError") {
      throw new Error("Server से जवाब आने में ज्यादा समय लग रहा है।");
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

export async function askRemoteAssistant(text) {
  const result = await requestJson("/assistant", {
    method: "POST",
    body: JSON.stringify({ text: String(text || "").trim() })
  });
  if (!result.answer) throw new Error("AI ने खाली जवाब दिया।");
  return result;
}

export async function checkBackendConnections() {
  return requestJson("/health?probe=1", { method: "GET" });
}
