# Bedrock ScriptForge — AI Studio

ScriptForge is an independent, mobile-friendly prompt-to-JavaScript studio for Minecraft Bedrock Script API projects.

## Live architecture
- **GitHub Pages** serves the responsive web editor.
- **Railway** runs the Node.js compilation API.
- The website submits a plain-language description to `POST /api/generate` and displays editable JavaScript.
- No third-party AI provider, paid inference API, or provider key is required.

## Current prompt compiler
The GitHub Pages / Railway compiler uses an authored domain-specific pipeline:
1. Normalize the user's description.
2. Split a request into separate behavior instructions.
3. Classify recognized Minecraft behavior intents.
4. Extract supported parameters such as timer intervals, item counts, coordinates, weather, and event IDs.
5. Compose JavaScript handlers and deduplicate `@minecraft/server` imports.
6. Return editable source, detected behavior labels, and notes.

Supported behavior patterns currently include:
- Player first spawn / join
- Player respawn, leave, and death
- Chat messages
- Block break, place, and interaction
- Item use with inventory rewards
- Selected player status effects
- Repeating timers
- Player teleportation
- Weather and world time
- Scoreboard objective creation
- Entity damage and spawn events
- Namespaced script events
- Multiple recognized behaviors in one request

Unsupported requests return an explicit message. The compiler does not pretend to understand arbitrary requests.

**Honest AI disclosure:** This is a custom deterministic code-generation compiler, not a trained large language model or a neural network trained from scratch. It analyzes known Minecraft behavior patterns and composes authored JavaScript templates. A genuinely general-purpose self-hosted language model would require model weights, substantial compute/memory, training or fine-tuning data, and a model-serving runtime; none is currently deployed by this project.

## Hatchable edition
The Hatchable project (`bedrock-scriptforge`) uses the same editor interface. Its API attempts the configured hosted language model first; if the provider is unavailable, it falls back to the built-in deterministic compiler for recognized behaviors. The model-backed path is not a model trained by this project. Hatchable's current project visibility is personal/private; change visibility in Hatchable Settings if it should be accessible to anonymous visitors.

## Run and test
Requires Node.js 20+.

```bash
npm test
npm start
```

Health endpoint: `GET /health`

Generation request:

```json
{
  "description": "When a player joins, welcome them. Every 15 seconds send a message.",
  "apiVersion": "2.12.0"
}
```

## Railway
Deploy the repository root from branch `main` as the existing `scriptforge-ai-api` service.
- `ALLOWED_ORIGINS=https://jomvlmrs1.github.io`
- Railway supplies `PORT`.
- No OpenAI key or other provider credentials are required.

## Production URLs
- Website: https://jomvlmrs1.github.io/ScriptForge/
- API: https://scriptforge-ai-api-production.up.railway.app
- Health: https://scriptforge-ai-api-production.up.railway.app/health

## Compatibility and disclaimer
Select an `@minecraft/server` stable version compatible with your target Minecraft release. API availability may differ by game version and pack configuration. Generated code is not executed or validated in Minecraft; review and test it in a development world.

Bedrock ScriptForge is not affiliated with, endorsed by, sponsored by, or connected to Microsoft or Mojang Studios. It is not an official Minecraft Bedrock Edition tool or Microsoft Script API service.


## Microsoft Learn stable Script API compatibility

ScriptForge uses the Microsoft Learn `@minecraft/server` stable reference as its API compatibility baseline:
[Microsoft Learn — minecraft/server module](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server/minecraft-server?view=minecraft-bedrock-stable).

The linked reference currently lists `@minecraft/server` **2.12.0** as the latest stable module version (the page also lists a separate preview version). ScriptForge's compatibility policy is to target the selected stable 2.x version, avoid preview/beta-only APIs, and report unsupported prompt fragments rather than silently pretending they were implemented. The generator is not a TypeScript compiler and does not execute code in Minecraft; generated scripts must still be reviewed against the exact game release and tested in a development world.

Generation responses expose `apiReference`, `compatibility`, and `generationMode` metadata so the UI and downstream clients can show the selected API target and its validation limits.


## Export and install a Behavior Pack

After generating and reviewing the JavaScript, use **Download .mcpack**. ScriptForge builds a ZIP-based Minecraft Bedrock Behavior Pack with:
- `manifest.json` declaring a data module and JavaScript script module.
- `scripts/<filename>.js` containing the editable generated source.
- A dependency on the selected stable `@minecraft/server` module version.

Open the downloaded `.mcpack` with Minecraft to import it. In the target world's settings, open **Behavior Packs → My Packs** and activate the imported pack. Choose an API module version supported by your installed Minecraft release, then test in a copy of the world. A successful download/import does not guarantee runtime behavior; check the in-game Content Log for script errors.
