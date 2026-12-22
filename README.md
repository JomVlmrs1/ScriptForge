# Bedrock ScriptForge

A mobile-friendly Minecraft Bedrock Script API code generator. GitHub Pages hosts the frontend, while a separate Railway service securely handles AI generation. Backend source code is maintained in this repository.

## Direct AI generation
1. Open the GitHub Pages website.
2. Enter a custom script description and select a stable `@minecraft/server` 2.x version.
3. Press **Generate JavaScript with AI**.
4. Generated JavaScript appears directly in the editable editor. Edit, copy, or download it as a `.js` file.

Normal generation does not require a GitHub issue form or GitHub sign-in.

## Architecture
- `index.html`: static GitHub Pages frontend.
- `server.js`: Node.js API deployed as a separate Railway service.
- `package.json`: backend runtime metadata and start command.

The frontend calls `/api/generate` on Railway. The backend calls the OpenAI API. The OpenAI key is never placed in frontend code, browser storage, or committed files.

## Railway configuration
Deploy this repository as a separate Railway service named **scriptforge-ai-api**. It runs `npm start` from the repository root.

Set these Railway service variables:
- `OPENAI_API_KEY`: your OpenAI API key (set privately in Railway; never commit it).
- `ALLOWED_ORIGINS`: `https://jomvlmrs1.github.io`
- Optional `OPENAI_MODEL`: defaults to `gpt-4o-mini`.

The Railway service domain configured in the frontend is `https://scriptforge-ai-api-production.up.railway.app`. The GitHub Pages editor calls this API directly.

Health check: `/health`. Generation endpoint: `POST /api/generate`.

The API includes normalized GitHub Pages origin validation (including pasted URLs with paths or trailing slashes), explicit CORS preflight handling, input validation, request-size limits, request timeouts, and a basic per-IP rate limit. The frontend now reports network/timeout failures separately from API error responses. This is a lightweight public endpoint, not an authentication system; monitor usage and adjust rate limits if needed.

If the browser reports **Cannot connect to the ScriptForge AI server**, open the health-check URL above. If it returns `status: ok`, the backend is reachable; if generation still fails, read the specific message shown in the editor. Confirm `ALLOWED_ORIGINS` includes `https://jomvlmrs1.github.io` (a full Pages URL is also normalized to its origin). Never put the OpenAI key in `index.html` or GitHub.

## Production deployment status

The production Railway service is **scriptforge-ai-api** at:

- API base URL: https://scriptforge-ai-api-production.up.railway.app
- Health check: https://scriptforge-ai-api-production.up.railway.app/health
- GitHub Pages site: https://jomvlmrs1.github.io/ScriptForge/

The Railway production environment has the required `OPENAI_API_KEY` variable configured. Its value is intentionally not stored in this repository. The latest recorded Railway deployment completed successfully, and the latest GitHub Pages workflow completed successfully.

To verify the API configuration at any time, open the health-check URL. A healthy configured response should contain `{"status":"ok","configured":true}`. This confirms that the server has an API key configured; it does not expose the key or guarantee that an individual generation request will succeed if the OpenAI account reaches a usage or quota limit.

## Compatibility
AI-generated scripts target the selected stable `@minecraft/server` 2.x dependency. Generated code may still require adjustment for a particular Bedrock version or behavior-pack setup. Review API calls and test in a development world before publishing.

Reference: https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server/minecraft-server?view=minecraft-bedrock-stable

## Disclaimer
Bedrock ScriptForge is an independent, AI-assisted project. It is not affiliated with, endorsed by, sponsored by, or connected to Microsoft or Mojang Studios. It is not an official Minecraft Bedrock Edition tool or Microsoft Script API service. Generated scripts should be reviewed and tested before use.
