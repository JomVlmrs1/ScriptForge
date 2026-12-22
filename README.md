# Bedrock ScriptForge

A mobile-friendly Minecraft Bedrock Script API JavaScript generator. GitHub Pages hosts the frontend and Railway runs the pure-JavaScript ScriptForge Native Engine. The engine has no OpenAI or third-party LLM dependency and needs no provider API key.

## Generate a script
1. Open https://jomvlmrs1.github.io/ScriptForge/
2. Describe a supported behavior and select a stable Script API 2.x version.
3. Select **Generate JavaScript**. The backend interprets the request with its own feature rules and emits editable JavaScript.
4. Review, edit, and test the result in a development world before release.

## Native engine and honest limitations
- `engine.js`: domain-specific intent detection, parameter extraction, and JavaScript templates.
- `server.js`: dependency-free Node.js HTTP API, CORS, request validation, and per-IP rate limiting.
- `index.html`: GitHub Pages editor and download workflow.
- `test/engine.test.js`: built-in Node.js tests.

The native engine currently supports player join, block break/place, block interaction, item use and inventory rewards, repeating timers, player teleport, weather, world time, scoreboard objectives, entity damage, entity spawn, and script events. Unsupported requests return a clear explanation rather than pretending to understand them or generating arbitrary unverified code.

This is a custom deterministic code-generation engine, not a newly trained neural network or general-purpose conversational model. It runs entirely from authored JavaScript rules and templates. Its feature coverage can be expanded in code over time.

## Architecture
- GitHub Pages: static frontend.
- Railway: Node.js backend running `npm start`.
- No OpenAI API calls, provider SDKs, external model, API key, or paid inference provider are used.

## Railway configuration
Deploy this repository as the existing `scriptforge-ai-api` service from branch `main`, repository root.
- `ALLOWED_ORIGINS=https://jomvlmrs1.github.io`
- Railway provides `PORT` automatically.
- No `OPENAI_API_KEY` or `OPENAI_MODEL` variables are required. You may remove the old OpenAI variables from Railway after the new deployment is verified.

Health check: `GET /health`.
Generation: `POST /api/generate` with JSON `{"description":"...","apiVersion":"2.12.0"}`.

Run tests locally with `npm test` (Node.js 20+).

## Production endpoints
- Website: https://jomvlmrs1.github.io/ScriptForge/
- API: https://scriptforge-ai-api-production.up.railway.app
- Health: https://scriptforge-ai-api-production.up.railway.app/health

## Compatibility and disclaimer
Generated scripts target the selected stable `@minecraft/server` 2.x dependency. API availability can vary with the Minecraft release and behavior-pack configuration; test scripts before publishing.

Bedrock ScriptForge is an independent AI-assisted project. It is not affiliated with, endorsed by, sponsored by, or connected to Microsoft or Mojang Studios. It is not an official Minecraft Bedrock Edition tool or Microsoft Script API service.
