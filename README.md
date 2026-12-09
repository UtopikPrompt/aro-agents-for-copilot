# Aro Agents for Copilot

A VS Code extension that publishes Aro's worker agents for GitHub Copilot Chat.

## Structure

- `agents/` - Markdown definitions for specialist worker agents contributed to Copilot.
- `agents/BackendApiSpecialist.agent.md` covers Express, FastAPI, Spring Boot, GraphQL, and tRPC; framework-specific procedures are contributed as skills by Aro Skills. Database/ORM-only schema and migration work remains with its dedicated specialist.
- `plugin.json` and `scripts/build-plugin.mjs` - Build a Copilot Agent Plugin distribution containing these workers plus Aro and AroJudge from the sibling Aro Management checkout.
- `scripts/` - Validation and maintenance scripts.
- `test/` - Tests for extension behavior.

## Dependencies

The agent extension depends on [Aro Skills for Copilot](https://github.com/UtopikPrompt/aro-skills-for-copilot) and GitHub Copilot Chat. Aro and AroJudge are contributed by [Aro Management for Copilot](https://github.com/UtopikPrompt/aro-mgmt-for-copilot), which depends on this extension for specialist workers.

When Aro Management is installed, its agent manager can disable individual specialist workers. Specialist agents remain available by default when the management extension is not installed.

## Development

```powershell
npm install
npm test
npm run lint
npm run package
```

To build the Copilot Agent Plugin, check out `aro-mgmt-for-copilot` beside this repository and run `npm run plugin:build`.