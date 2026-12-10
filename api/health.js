const requestBuckets = globalThis.__mitraHealthRequestBuckets || new Map();
globalThis.__mitraHealthRequestBuckets = requestBuckets;

function sendJson(res, status, body) {
  res.status(status);
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  return res.json(body);
}

function getClientKey(req) {
  const forwarded = req.headers?.["x-forwarded-for"];
  const firstForwarded = Array.isArray(forwarded) ? forwarded[0] : String(forwarded || "").split(",")[0];
  return String(firstForwarded || req.socket?.remoteAddress || "unknown").trim().slice(0, 100);
}

function isRateLimited(key, probe) {
  const now = Date.now();
  let bucket = requestBuckets.get(key);
  if (!bucket || now - bucket.startedAt >= 60_000) {
    bucket = { startedAt: now, count: 0, probes: 0 };
    requestBuckets.set(key, bucket);
  }
  bucket.count += 1;
  if (probe) bucket.probes += 1;
  if (requestBuckets.size > 500) {
    for (const [entryKey, entry] of requestBuckets) {
      if (now - entry.startedAt >= 60_000) requestBuckets.delete(entryKey);
    }
  }
  return bucket.count > 15 || bucket.probes > 4;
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

function hasTextContent(content) {
  if (typeof content === "string") return content.trim().length > 0;
  if (Array.isArray(content)) {
    return content.some(part => String(part?.text || "").trim().length > 0);
  }
  return false;
}

async function probeOpenRouter(apiKey) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 18_000);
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
        max_tokens: 512,
        temperature: 0,
        messages: [{ role: "user", content: "Say OK." }]
      }),
      signal: controller.signal
    });
    const body = await response.json().catch(() => ({}));
    const choice = body?.choices?.[0];
    const finishReason = choice?.finish_reason || null;
    const hasAnswer = hasTextContent(choice?.message?.content);
    let status = "connected";
    if (response.status === 401 || response.status === 403) status = "invalid_key";
    else if (response.status === 429) status = "rate_limited";
    else if (!response.ok || body?.error || choice?.error) status = "provider_error";
    else if (!hasAnswer && finishReason === "length") status = "output_limit";
    else if (!hasAnswer) status = "empty_response";

    return {
      configured: true,
      connected: response.ok && !body?.error && !choice?.error && hasAnswer,
      status,
      httpStatus: response.status,
      ...(finishReason ? { finishReason } : {}),
      ...(body?.model ? { model: body.model } : {})
    };
  } catch (error) {
    return {
      configured: true,
      connected: false,
      status: error?.name === "AbortError" ? "timeout" : "unreachable"
    };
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
    const status = response.ok
      ? "connected"
      : response.status === 401 || response.status === 403
        ? "invalid_token"
        : response.status === 400
          ? "proxy_configuration"
          : response.status === 502 || response.status === 503
            ? "tunnel_unavailable"
            : "http_error";
    return {
      configured: true,
      connected: response.ok,
      status,
      httpStatus: response.status
    };
  } catch (error) {
    return {
      configured: true,
      connected: false,
      status: error?.name === "AbortError" ? "timeout" : "unreachable"
    };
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

  const probeParam = req.query?.probe || new URL(req.url || "/", "https://mitra.invalid").searchParams.get("probe");
  const shouldProbeOpenRouter = String(probeParam || "") === "1";
  if (isRateLimited(getClientKey(req), shouldProbeOpenRouter)) {
    return sendJson(res, 429, { ok: false, error: "Connection checks are being requested too often. Try again shortly." });
  }

  const openRouterKey = process.env.OPENROUTER_API_KEY || "";
  const homeAssistantUrl = validHomeAssistantUrl(process.env.HOME_ASSISTANT_URL || "");
  const homeAssistantToken = process.env.HOME_ASSISTANT_TOKEN || "";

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
