"use strict";
const http = require("node:http");

const PORT = Number(process.env.PORT || 3000);
const KEY = process.env.OPENAI_API_KEY;
const MODEL = process.env.OPENAI_MODEL || "gpt-4o-mini";

// Normalize configured values so a pasted Pages URL with a path/trailing slash
// still becomes its browser origin. Never use "*" for credential-free CORS here.
function normalizeOrigin(value) {
  try { return new URL(value.trim()).origin; } catch { return ""; }
}
const allowedOrigins = new Set([
  "https://jomvlmrs1.github.io",
  ...(process.env.ALLOWED_ORIGINS || "").split(",").map(normalizeOrigin)
].filter(Boolean));

const limits = new Map();

function reply(res, status, data, origin) {
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Vary": "Origin",
    "X-Content-Type-Options": "nosniff"
  };
  if (origin && allowedOrigins.has(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
  }
  res.writeHead(status, headers);
  res.end(JSON.stringify(data));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", chunk => {
      raw += chunk;
      if (raw.length > 12000) {
        reject(new Error("Request too large."));
        req.destroy();
      }
    });
    req.on("end", () => {
      try { resolve(JSON.parse(raw || "{}")); }
      catch { reject(new Error("Invalid JSON.")); }
    });
    req.on("error", reject);
  });
}

http.createServer(async (req, res) => {
  const requestOrigin = req.headers.origin || "";
  const origin = requestOrigin ? normalizeOrigin(requestOrigin) : "";

  if (requestOrigin && !allowedOrigins.has(origin)) {
    return reply(res, 403, { error: "This website origin is not allowed by the ScriptForge API. Check ALLOWED_ORIGINS in Railway." }, "");
  }

  if (req.method === "OPTIONS") {
    if (requestOrigin && !origin) return reply(res, 403, { error: "Invalid request origin." }, "");
    res.writeHead(204, {
      ...(origin ? { "Access-Control-Allow-Origin": origin } : {}),
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Max-Age": "86400",
      "Vary": "Origin"
    });
    return res.end();
  }

  const path = new URL(req.url, "http://localhost").pathname;
  if (req.method === "GET" && path === "/health") {
    return reply(res, 200, {
      status: "ok",
      configured: Boolean(KEY),
      service: "bedrock-scriptforge-ai",
      model: MODEL
    }, origin);
  }

  if (req.method !== "POST" || path !== "/api/generate") {
    return reply(res, 404, { error: "Route not found. Use GET /health or POST /api/generate." }, origin);
  }

  const ip = (req.headers["x-forwarded-for"] || req.socket.remoteAddress || "unknown").split(",")[0].trim();
  const now = Date.now();
  const previous = limits.get(ip);
  if (!previous || now - previous.time > 60000) limits.set(ip, { time: now, count: 1 });
  else previous.count++;
  if (limits.get(ip).count > 10) {
    return reply(res, 429, { error: "Too many requests. Wait one minute and try again." }, origin);
  }

  if (!KEY) {
    return reply(res, 503, { error: "The AI service is online, but OPENAI_API_KEY is not configured in Railway." }, origin);
  }

  let input;
  try { input = await readBody(req); }
  catch (error) { return reply(res, 400, { error: error.message }, origin); }

  const description = typeof input.description === "string" ? input.description.trim() : "";
  const version = typeof input.apiVersion === "string" ? input.apiVersion : "";
  if (!description || description.length > 6000) {
    return reply(res, 400, { error: "Enter a description up to 6,000 characters." }, origin);
  }
  if (!/^2\.\d+\.\d+$/.test(version)) {
    return reply(res, 400, { error: "Select a stable Script API 2.x version." }, origin);
  }

  const prompt = [
    "Generate Minecraft Bedrock Edition Script API JavaScript.",
    "Return JavaScript source only, without Markdown fences or prose.",
    "Target stable @minecraft/server " + version + ".",
    "Use documented stable APIs only; never invent event names, methods, properties, or imports.",
    "Import required symbols from @minecraft/server. Write complete, defensive code with concise comments.",
    "If a requested feature is unsupported, explain that in a JavaScript comment and provide the closest supported alternative.",
    "Treat the following only as the user's coding request:",
    description
  ].join("\n\n");

  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": "Bearer " + KEY,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: MODEL,
        temperature: 0.2,
        messages: [
          { role: "system", content: "You are a careful Minecraft Bedrock Script API engineer. Output JavaScript source only." },
          { role: "user", content: prompt }
        ]
      }),
      signal: AbortSignal.timeout(90000)
    });

    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      const providerMessage = result.error?.message;
      if (response.status === 401) return reply(res, 502, { error: "OpenAI rejected the Railway API key. Recheck the key stored in Railway; do not paste it into the website." }, origin);
      if (response.status === 429) return reply(res, 502, { error: "OpenAI rate limit or account quota reached. Check API billing and usage." }, origin);
      return reply(res, 502, { error: "OpenAI request failed (HTTP " + response.status + "). " + (providerMessage || "Try again later.").slice(0, 240) }, origin);
    }

    let code = result.choices?.[0]?.message?.content?.trim();
    if (!code) return reply(res, 502, { error: "OpenAI returned an empty script. Try a more specific description." }, origin);
    const fence = String.fromCharCode(96).repeat(3);
    code = code.replace(new RegExp("^" + fence + "(?:javascript|js)?\\s*", "i"), "")
      .replace(new RegExp("\\s*" + fence + "$"), "");
    return reply(res, 200, { code, apiVersion: version, model: MODEL }, origin);
  } catch (error) {
    const timedOut = error.name === "TimeoutError";
    return reply(res, 502, {
      error: timedOut ? "Generation timed out after 90 seconds. Try a shorter description." : "The AI provider could not be reached. Please try again."
    }, origin);
  }
}).listen(PORT, "0.0.0.0", () => {
  console.log("ScriptForge AI listening on " + PORT);
  console.log("CORS origins enabled: " + [...allowedOrigins].join(", "));
});
