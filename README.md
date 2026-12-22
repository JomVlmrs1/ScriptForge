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

After Railway generates a public domain, set that exact URL as `API_BASE_URL` in `index.html` (without a trailing slash), then commit the frontend update and let GitHub Pages publish it.

Health check: `/health`. Generation endpoint: `POST /api/generate`.

The API includes origin validation, input validation, request-size limits, and a basic per-IP rate limit. This is a lightweight public endpoint, not an authentication system; monitor usage and adjust rate limits if needed.

## Compatibility
AI-generated scripts target the selected stable `@minecraft/server` 2.x dependency. Generated code may still require adjustment for a particular Bedrock version or behavior-pack setup. Review API calls and test in a development world before publishing.

Reference: https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server/minecraft-server?view=minecraft-bedrock-stable

## Disclaimer
Bedrock ScriptForge is an independent, AI-assisted project. It is not affiliated with, endorsed by, sponsored by, or connected to Microsoft or Mojang Studios. It is not an official Minecraft Bedrock Edition tool or Microsoft Script API service. Generated scripts should be reviewed and tested before use.
