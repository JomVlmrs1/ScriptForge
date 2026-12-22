"use strict";
const http = require("node:http");
const { generate } = require("./engine");

const PORT = Number(process.env.PORT || 3000);
const allowedOrigins = new Set([
  "https://jomvlmrs1.github.io",
  ...(process.env.ALLOWED_ORIGINS || "").split(",").map(value => {
    try { return new URL(value.trim()).origin; } catch { return ""; }
  })
].filter(Boolean));
const limits = new Map();

function reply(res, status, data, origin) {
  const headers = { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "Vary": "Origin", "X-Content-Type-Options": "nosniff" };
  if (origin && allowedOrigins.has(origin)) headers["Access-Control-Allow-Origin"] = origin;
  res.writeHead(status, headers);
  res.end(JSON.stringify(data));
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", chunk => {
      raw += chunk;
      if (raw.length > 12000) { reject(new Error("Request too large.")); req.destroy(); }
    });
    req.on("end", () => {
      try { resolve(JSON.parse(raw || "{}")); } catch { reject(new Error("Invalid JSON.")); }
    });
    req.on("error", reject);
  });
}

http.createServer(async (req, res) => {
  const requestOrigin = req.headers.origin || "";
  let origin = "";
  try { origin = requestOrigin ? new URL(requestOrigin).origin : ""; } catch {}
  if (requestOrigin && !allowedOrigins.has(origin)) return reply(res, 403, { error: "This website origin is not allowed by ScriptForge." }, "");

  if (req.method === "OPTIONS") {
    res.writeHead(204, { ...(origin ? { "Access-Control-Allow-Origin": origin } : {}), "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Max-Age": "86400", "Vary": "Origin" });
    return res.end();
  }
  const path = new URL(req.url, "http://localhost").pathname;
  if (req.method === "GET" && path === "/health") {
    return reply(res, 200, { status: "ok", service: "bedrock-scriptforge-ai", engine: "scriptforge-native", provider: "none", configured: true }, origin);
  }
  if (req.method !== "POST" || path !== "/api/generate") return reply(res, 404, { error: "Route not found. Use GET /health or POST /api/generate." }, origin);

  const ip = (req.headers["x-forwarded-for"] || req.socket.remoteAddress || "unknown").split(",")[0].trim();
  const now = Date.now(), previous = limits.get(ip);
  if (!previous || now - previous.time > 60000) limits.set(ip, { time: now, count: 1 });
  else previous.count++;
  if (limits.get(ip).count > 20) return reply(res, 429, { error: "Too many requests. Wait one minute and try again." }, origin);

  let input;
  try { input = await readBody(req); } catch (error) { return reply(res, 400, { error: error.message }, origin); }
  const description = typeof input.description === "string" ? input.description.trim() : "";
  const version = typeof input.apiVersion === "string" ? input.apiVersion : "";
  if (!description || description.length > 6000) return reply(res, 400, { error: "Enter a description up to 6,000 characters." }, origin);
  if (!/^2\.\d+\.\d+$/.test(version)) return reply(res, 400, { error: "Select a stable Script API 2.x version." }, origin);

  try {
    const output = generate(description, version);
    if (output.error) return reply(res, 422, output, origin);
    return reply(res, 200, output, origin);
  } catch (error) {
    console.error("[ScriptForge Native Engine]", error);
    return reply(res, 500, { error: "The ScriptForge generation engine encountered an internal error." }, origin);
  }
}).listen(PORT, "0.0.0.0", () => {
  console.log("ScriptForge Native Engine listening on " + PORT);
  console.log("CORS origins enabled: " + [...allowedOrigins].join(", "));
});
