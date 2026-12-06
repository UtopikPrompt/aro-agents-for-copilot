# Aro Agents for Copilot

A VS Code extension that publishes Aro's worker agents for GitHub Copilot Chat.

## Structure

- `agents/` - Markdown agent definitions for Copilot. Aro is a thin dispatcher: it picks a worker by `description` and acceptance criteria, uses AroJudge for consequential review, and returns evidence-based results.
- `plugin.json` and `scripts/build-plugin.mjs` - Build a Copilot Agent Plugin distribution.
- `scripts/` - Validation and maintenance scripts.
- `test/` - Tests for extension behavior.

## Dependencies

The agent extension depends on [Aro Skills for Copilot](https://github.com/UtopikPrompt/aro-skills-for-copilot) and GitHub Copilot Chat.

When [Aro Management for Copilot](https://github.com/UtopikPrompt/aro-mgmt-for-copilot) is installed, its agent manager can disable individual agents. All agents remain available by default when the management extension is not installed.

## Development

```powershell
npm install
npm test
npm run lint
npm run package
```