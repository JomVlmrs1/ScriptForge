"use strict";
const http = require("node:http");
const { generate } = require("./engine");

const PORT = Number(process.env.PORT || 3000);
const MAX_BODY_BYTES = 256 * 1024;
const MAX_DESCRIPTION_CHARS = 20000;
const RATE_LIMIT = 60;
const WINDOW_MS = 60000;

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
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer"
  };
  if (origin && allowedOrigins.has(origin)) headers["Access-Control-Allow-Origin"] = origin;
  res.writeHead(status, headers);
  res.end(JSON.stringify(data));
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", chunk => {
      raw += chunk;
      if (Buffer.byteLength(raw) > MAX_BODY_BYTES) {
        reject(new Error("Request body is too large."));
        req.destroy();
      }
    });
    req.on("end", () => {
      try { resolve(JSON.parse(raw || "{}")); }
      catch { reject(new Error("Invalid JSON request body.")); }
    });
    req.on("error", reject);
  });
}
function rateLimited(ip, now) {
  const record = limits.get(ip);
  if (!record || now - record.startedAt >= WINDOW_MS) {
    limits.set(ip, { startedAt: now, count: 1 });
    return false;
  }
  record.count += 1;
  return record.count > RATE_LIMIT;
}
setInterval(() => {
  const now = Date.now();
  for (const [ip, record] of limits) {
    if (now - record.startedAt > WINDOW_MS * 2) limits.delete(ip);
  }
}, WINDOW_MS).unref();

const server = http.createServer(async (req, res) => {
  const requestOrigin = req.headers.origin || "";
  const origin = requestOrigin ? normalizeOrigin(requestOrigin) : "";
  if (requestOrigin && (!origin || !allowedOrigins.has(origin))) {
    return reply(res, 403, { error: "This website origin is not allowed by the ScriptForge API." }, "");
  }
  if (req.method === "OPTIONS") {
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
  if (req.method === "GET" && (path === "/" || path === "/health")) {
    return reply(res, 200, {
      status: "ok",
      service: "bedrock-scriptforge-api",
      engine: "scriptforge-compiler",
      engineType: "deterministic-domain-specific-compiler",
      trainedLanguageModel: false,
      externalProvider: false,
      description: "Prompt analysis, behavior classification, parameter extraction and compositional JavaScript generation using authored rules aligned to the Microsoft Learn stable @minecraft/server reference.",
      apiReference: "https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server/minecraft-server?view=minecraft-bedrock-stable",
      documentedLatestStable: "2.12.0",
      compatibilityPolicy: "Stable APIs only; preview/beta APIs are excluded; generated code still requires in-game testing.",
      endpoint: "POST /api/generate",
      maxDescriptionCharacters: MAX_DESCRIPTION_CHARS,
      supportedFeatures: [
        "player join", "player respawn", "player leave", "player death", "chat messages",
        "block break", "block place", "block interaction", "item use and rewards", "player status effects",
        "repeating timers", "player teleport", "weather", "world time",
        "scoreboard objectives", "entity damage", "entity spawn", "script events",
        "multiple combined behaviors"
      ]
    }, origin);
  }
  if (req.method !== "POST" || path !== "/api/generate") {
    return reply(res, 404, { error: "Route not found. Use GET /health or POST /api/generate." }, origin);
  }
  const ip = (req.headers["x-forwarded-for"] || req.socket.remoteAddress || "unknown").split(",")[0].trim();
  if (rateLimited(ip, Date.now())) {
    return reply(res, 429, { error: "Generation limit reached (60 requests per minute). Please wait and try again." }, origin);
  }
  let input;
  try { input = await readBody(req); }
  catch (error) { return reply(res, 400, { error: error.message }, origin); }

  const description = typeof input.description === "string" ? input.description.trim() : "";
  const version = typeof input.apiVersion === "string" ? input.apiVersion : "";
  if (!description || description.length > MAX_DESCRIPTION_CHARS) {
    return reply(res, 400, { error: "Enter a description containing 1 to 20,000 characters." }, origin);
  }
  if (!/^2\.\d+\.\d+$/.test(version)) {
    return reply(res, 400, { error: "Select a supported stable Script API 2.x version." }, origin);
  }
  try {
    const result = generate(description, version);
    if (result.error) {
      return reply(res, 422, {
        error: result.error,
        engine: "scriptforge-compiler",
        supportedFeatures: [
          "player join/respawn/leave/death", "chat messages", "block break/place/interact",
          "item use and rewards", "player status effects", "repeating timers", "teleport", "weather", "time",
          "scoreboard", "entity damage/spawn", "script events"
        ]
      }, origin);
    }
    if (typeof result.code !== "string" || !result.code.trim() || result.code.length > 50000) {
      return reply(res, 500, { error: "The compiler returned invalid or oversized JavaScript." }, origin);
    }
    return reply(res, 200, {
      code: result.code,
      apiVersion: result.apiVersion || version,
      engine: result.engine || "scriptforge-compiler",
      features: result.features || [],
      descriptions: result.descriptions || [],
      apiReference: result.apiReference,
      compatibility: result.compatibility,
      generationMode: result.generationMode || "deterministic-rule-compiler",
      unsupported: result.unsupported || [],
      notes: result.notes || []
    }, origin);
  } catch (error) {
    console.error("[ScriptForge] Compilation failed:", error);
    return reply(res, 500, {
      error: "The ScriptForge compiler could not process this request. Try simplifying the behavior description."
    }, origin);
  }
});

server.listen(PORT, "0.0.0.0", () => {
  console.log("Bedrock ScriptForge API listening on " + PORT);
  console.log("Compiler: ScriptForge prompt-to-script compiler");
  console.log("External AI provider: disabled");
  console.log("CORS origins enabled: " + [...allowedOrigins].join(", "));
});
