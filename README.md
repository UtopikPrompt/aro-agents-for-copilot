# Aro Agents for Copilot

A VS Code extension that publishes Aro's worker agents for GitHub Copilot Chat.

## Structure

- `agents/` - Markdown agent definitions with an `aro.group` frontmatter field. Aro is a thin dispatcher: it picks a worker by its `description`, and the group field assigns each agent to a management group. Advisors were removed to reduce always-loaded context.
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