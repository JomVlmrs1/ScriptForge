# Bedrock ScriptForge

A mobile-friendly Minecraft Bedrock Script API code generator. The GitHub Pages website is static; custom AI generation is handled by a GitHub Actions workflow stored in this repository.

## How AI generation works

1. Open the GitHub Pages website and describe the script.
2. Select **Generate with GitHub AI**. The site opens a prefilled GitHub issue.
3. Submit the issue. The repository's `.github/workflows/scriptforge-ai.yml` workflow calls the AI provider and posts JavaScript as an issue comment.
4. Copy the generated JavaScript from the comment into the website editor to edit or download it.

Repository owners, members, collaborators, and recognized contributors can trigger generation. The website does not call Hatchable and does not contain an API key.

## Required repository setup

Add an Actions repository secret named `OPENAI_API_KEY`:

**Repository → Settings → Secrets and variables → Actions → New repository secret**

Use an API key for an OpenAI account with API access. Never paste the key into `index.html`, issue text, or any committed file. If this secret is missing, the workflow posts setup instructions instead of attempting generation.

## Compatibility

Generated scripts target the selected stable `@minecraft/server` 2.x dependency. AI-generated code can still require adjustment for a particular Bedrock version or behavior-pack setup. Review the API calls and test in a development world before publishing.

Reference: https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server/minecraft-server?view=minecraft-bedrock-stable

Bedrock ScriptForge is an independent project and is not affiliated with, endorsed by, sponsored by, or connected to Microsoft or Mojang Studios.
