# Aro Agents for Copilot

A native Agent Plugin containing Aro's specialist worker agents for GitHub
Copilot.

## Structure

- `plugin.json` — Agent Plugins 1.0 manifest.
- `com.github.copilot/agents/` — Copilot-specific agent definitions.
- `scripts/` — plugin validation and maintenance scripts.
- `test/` — behavior and manifest tests.

The plugin supplies specialist workers. Aro, Aro Judge, and executable
management tools are owned by
[Aro Management for Copilot](https://github.com/UtopikPrompt/aro-mgmt-for-copilot).

Reusable skills are supplied separately by
[Aro Skills for Copilot](https://github.com/UtopikPrompt/aro-skills-for-copilot).
Agent Plugins 1.0 has no extension-dependency field, so install those plugins
separately when their components are required.

## Installation

In VS Code, use **Chat: Install Plugin from Source** and select this repository
or a local clone. For development, the repository can also be registered with
the `chat.pluginLocations` setting.

## Development

```powershell
npm install
npm test
npm run lint
```

Release tags must match the version in `plugin.json`.
