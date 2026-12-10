function sendJson(res, status, body) {
  res.status(status);
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  return res.json(body);
}

function validHomeAssistantUrl(value) {
  if (!value) return null;
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "https:" || parsed.username || parsed.password) return null;
    parsed.pathname = parsed.pathname.replace(/\/+$/, "");
    parsed.search = "";
    parsed.hash = "";
    return parsed.toString().replace(/\/$/, "");
  } catch {
    return null;
  }
}

async function probeOpenRouter(apiKey) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12_000);
  try {
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "X-OpenRouter-Title": "Mitra AI connection check"
      },
      body: JSON.stringify({
        model: process.env.OPENROUTER_MODEL || "openrouter/free",
        max_tokens: 8,
        temperature: 0,
        messages: [{ role: "user", content: "Reply with exactly: OK" }]
      }),
      signal: controller.signal
    });
    const body = await response.json().catch(() => ({}));
    return {
      configured: true,
      connected: response.ok && Boolean(body?.choices?.[0]?.message?.content),
      status: response.ok ? "connected" : response.status === 401 ? "invalid_key" : response.status === 429 ? "rate_limited" : "provider_error"
    };
  } catch {
    return { configured: true, connected: false, status: "unreachable" };
  } finally {
    clearTimeout(timeout);
  }
}

async function probeHomeAssistant(baseUrl, token) {
  if (!baseUrl || !token) return { configured: false, connected: false, status: "missing_configuration" };
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 9_000);
  try {
    const response = await fetch(`${baseUrl}/api/`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json"
      },
      signal: controller.signal,
      redirect: "follow"
    });
    return {
      configured: true,
      connected: response.ok,
      status: response.ok ? "connected" : response.status === 401 || response.status === 403 ? "invalid_token" : "http_error"
    };
  } catch {
    return { configured: true, connected: false, status: "unreachable" };
  } finally {
    clearTimeout(timeout);
  }
}

module.exports = async function healthHandler(req, res) {
  if (req.method === "OPTIONS") return sendJson(res, 200, { ok: true });
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET, OPTIONS");
    return sendJson(res, 405, { ok: false, error: "Method not allowed." });
  }

  const openRouterKey = process.env.OPENROUTER_API_KEY || "";
  const homeAssistantUrl = validHomeAssistantUrl(process.env.HOME_ASSISTANT_URL || "");
  const homeAssistantToken = process.env.HOME_ASSISTANT_TOKEN || "";
  const shouldProbeOpenRouter = req.query?.probe === "1";

  const homeAssistantPromise = probeHomeAssistant(homeAssistantUrl, homeAssistantToken);
  const openRouterPromise = shouldProbeOpenRouter
    ? (openRouterKey
        ? probeOpenRouter(openRouterKey)
        : Promise.resolve({ configured: false, connected: false, status: "missing_key" }))
    : Promise.resolve({
        configured: Boolean(openRouterKey),
        connected: null,
        status: openRouterKey ? "configured_not_tested" : "missing_key"
      });

  const [homeAssistant, openRouter] = await Promise.all([homeAssistantPromise, openRouterPromise]);
  return sendJson(res, 200, {
    ok: true,
    backend: "online",
    services: {
      openRouter,
      homeAssistant
    }
  });
};
