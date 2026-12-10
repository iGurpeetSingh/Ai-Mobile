import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const assistantHandler = require("../api/assistant.js");
const healthHandler = require("../api/health.js");

function createResponse() {
  return {
    statusCode: 200,
    headers: {},
    body: null,
    setHeader(name, value) { this.headers[name.toLowerCase()] = value; },
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return body; }
  };
}

function request(method, ip, body = undefined, query = {}) {
  return {
    method,
    body,
    query,
    url: "/api/health",
    headers: { "x-forwarded-for": ip },
    socket: { remoteAddress: ip }
  };
}

const originalFetch = global.fetch;
const originalEnv = {
  OPENROUTER_API_KEY: process.env.OPENROUTER_API_KEY,
  OPENROUTER_MODEL: process.env.OPENROUTER_MODEL,
  HOME_ASSISTANT_URL: process.env.HOME_ASSISTANT_URL,
  HOME_ASSISTANT_TOKEN: process.env.HOME_ASSISTANT_TOKEN
};

function restoreEnvironment() {
  for (const [key, value] of Object.entries(originalEnv)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  global.fetch = originalFetch;
}

test("assistant endpoint rejects empty prompts before contacting OpenRouter", async () => {
  process.env.OPENROUTER_API_KEY = "test-only-key";
  let called = false;
  global.fetch = async () => { called = true; throw new Error("unexpected fetch"); };
  const res = createResponse();

  await assistantHandler(request("POST", "198.51.100.10", { text: "   " }), res);

  assert.equal(res.statusCode, 400);
  assert.equal(called, false);
  restoreEnvironment();
});

test("assistant endpoint calls OpenRouter server-side and returns only the answer", async () => {
  process.env.OPENROUTER_API_KEY = "server-side-test-secret";
  process.env.OPENROUTER_MODEL = "openrouter/free";
  let requestOptions;
  global.fetch = async (url, options) => {
    requestOptions = { url, options };
    return {
      ok: true,
      status: 200,
      json: async () => ({ model: "test/free-model", choices: [{ message: { content: "नमस्ते! मैं Mitra हूँ।" } }] })
    };
  };
  const res = createResponse();

  await assistantHandler(request("POST", "198.51.100.11", { text: "नमस्ते" }), res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.answer, "नमस्ते! मैं Mitra हूँ।");
  assert.equal(requestOptions.url, "https://openrouter.ai/api/v1/chat/completions");
  assert.equal(requestOptions.options.headers.Authorization, "Bearer server-side-test-secret");
  assert.equal(JSON.stringify(res.body).includes("server-side-test-secret"), false);
  restoreEnvironment();
});

test("health endpoint checks Home Assistant using its server-side token without returning it", async () => {
  process.env.HOME_ASSISTANT_URL = "https://ha.example.test";
  process.env.HOME_ASSISTANT_TOKEN = "ha-server-secret";
  delete process.env.OPENROUTER_API_KEY;
  let authorizationHeader = "";
  global.fetch = async (url, options) => {
    assert.equal(url, "https://ha.example.test/api/");
    authorizationHeader = options.headers.Authorization;
    return { ok: true, status: 200 };
  };
  const res = createResponse();

  await healthHandler(request("GET", "198.51.100.12"), res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.services.homeAssistant.connected, true);
  assert.equal(authorizationHeader, "Bearer ha-server-secret");
  assert.equal(JSON.stringify(res.body).includes("ha-server-secret"), false);
  restoreEnvironment();
});

test("health endpoint probes OpenRouter only when explicitly requested", async () => {
  process.env.OPENROUTER_API_KEY = "openrouter-server-secret";
  process.env.HOME_ASSISTANT_URL = "";
  process.env.HOME_ASSISTANT_TOKEN = "";
  let upstreamCalls = 0;
  global.fetch = async (url, options) => {
    upstreamCalls += 1;
    assert.equal(url, "https://openrouter.ai/api/v1/chat/completions");
    assert.equal(options.headers.Authorization, "Bearer openrouter-server-secret");
    return {
      ok: true,
      status: 200,
      json: async () => ({ choices: [{ message: { content: "OK" } }] })
    };
  };
  const res = createResponse();

  await healthHandler(request("GET", "198.51.100.13", undefined, { probe: "1" }), res);

  assert.equal(res.body.services.openRouter.connected, true);
  assert.equal(res.body.services.homeAssistant.connected, false);
  assert.equal(upstreamCalls, 1);
  assert.equal(JSON.stringify(res.body).includes("openrouter-server-secret"), false);
  restoreEnvironment();
});

test("assistant endpoint rate-limits repeated requests from one client key", async () => {
  process.env.OPENROUTER_API_KEY = "test-only-key";
  let upstreamCalls = 0;
  global.fetch = async () => {
    upstreamCalls += 1;
    return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: "OK" } }] }) };
  };

  let lastResponse;
  for (let i = 0; i < 9; i += 1) {
    const res = createResponse();
    await assistantHandler(request("POST", "198.51.100.14", { text: "test " + i }), res);
    lastResponse = res;
  }

  assert.equal(lastResponse.statusCode, 429);
  assert.equal(upstreamCalls, 8);
  restoreEnvironment();
});


test("health endpoint distinguishes an empty OpenRouter completion from a connected response", async () => {
  process.env.OPENROUTER_API_KEY = "openrouter-server-secret";
  process.env.HOME_ASSISTANT_URL = "";
  process.env.HOME_ASSISTANT_TOKEN = "";
  global.fetch = async () => ({
    ok: true,
    status: 200,
    json: async () => ({ choices: [{ message: { content: "" } }] })
  });
  const res = createResponse();

  await healthHandler(request("GET", "198.51.100.15", undefined, { probe: "1" }), res);

  assert.equal(res.body.services.openRouter.connected, false);
  assert.equal(res.body.services.openRouter.status, "empty_response");
  assert.equal(res.body.services.openRouter.httpStatus, 200);
  restoreEnvironment();
});
