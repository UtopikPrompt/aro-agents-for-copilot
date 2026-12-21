# Aro Agents for Copilot

A native Agent Plugin containing Aro's specialist worker agents for GitHub
Copilot.

## Structure

- `plugin.json` — Agent Plugins 1.0 manifest.
- `com.github.copilot/icon.png` — Copilot plugin icon.
- `com.github.copilot/agents/` — Copilot-specific agent definitions.
- `scripts/` — plugin validation and maintenance scripts.
- `test/` — behavior and manifest tests.

The plugin supplies specialist workers. Aro, the phase-specific Preflight and
Quality Judges, and executable management tools are owned by
[Aro Management for Copilot](https://github.com/UtopikPrompt/aro-mgmt-for-copilot).

Reusable skills are supplied separately by
[Aro Skills for Copilot](https://github.com/UtopikPrompt/aro-skills-for-copilot).
Agent Plugins 1.0 has no extension-dependency field, so install those plugins
separately when their components are required.

## Unexpected changes are preserved

Every worker treats unexpected file/worktree changes—including staged, unstaged,
untracked, and newly appearing edits—as potentially manual user changes or
parallel-session changes, not as evidence of agent error. Workers re-inspect
status and diffs, reassess scope, and preserve all unrelated work. They continue
only on non-overlapping, unambiguous intended edits; otherwise they stop and
report the affected files and the smallest decision needed.

## Generalist fallback and missing-agent reports

- Aro calls `aroGetModelPolicy` before worker invocations and follows the
  returned routing matrix.
- `Aro · Generalist` is contributed by Aro Management so it remains available
  as a last-resort worker when this specialist plugin is not installed or is
  unavailable. It never replaces the normal specialist roster.
- A confirmed unsupported capability is emitted as a structured `NO_RIGHT_FIT`
  record.
- The record is reviewed in a post-work popup/flow, then optionally routed to
  `Aro · GitHub Issues and Projects Specialist`.
- Missing-agent reports are filed only in
  `UtopikPrompt/aro-agents-for-copilot`, after explicit review and approval.
- Reports use privacy-safe redaction and stable deduplication keys; secrets,
  personal data, full prompts, source diffs, and unrelated logs are excluded,
  and duplicate issues are not created.
- Aro Management exposes the post-work review as a Requests page and in Routing
  Insights, with review, edit, suppress, defer, and explicit issue-draft
  routing states. The management UI never creates or submits an issue silently.

## Installation

Agent Plugins are distributed as source directories, not as VS Code extensions
or `.vsix` files. Enable `chat.plugins.enabled`, then install this repository
directly using one of these supported paths:

### VS Code

- Run **Chat: Install Plugin from Source** and enter
  `https://github.com/UtopikPrompt/aro-agents-for-copilot`, or select a local
  clone.
- In a Copilot harness session, run:

  ```text
  /plugin install UtopikPrompt/aro-agents-for-copilot
  ```

### GitHub Copilot CLI

```shell
copilot plugin install UtopikPrompt/aro-agents-for-copilot
```

For local development, register the checkout with the experimental
`chat.pluginLocations` setting instead:

```json
{
  "chat.pluginLocations": {
    "/path/to/aro-agents-for-copilot": true
  }
}
```

## Publication and updates

The repository itself is the installable distribution. There is no Visual
Studio Marketplace or npm publication step, and the removed `vsce` workflow is
not applicable to a native Agent Plugin.

A plugin marketplace is a separate discovery catalog backed by a
`marketplace.json`; it is not created by publishing a VS Code extension or a
GitHub Actions artifact. This repository is not currently registered in such a
catalog. Direct source installation is the supported publication path for it.
Marketplace listing would require a `marketplace.json` catalog and a registered
marketplace source; inclusion in a curated marketplace would also depend on
that marketplace's review process.

GitHub releases and tags may be used to record source versions. They do not
upload a plugin package and are not the path used by the direct-install
commands above. GitHub automatically exposes source archives for releases.
The manually triggered release workflow defaults to `main` and patch-bumps
the current package version when no version is supplied. It synchronizes
`plugin.json` with the release version and does not publish to a marketplace.

## Development

```powershell
npm install
npm test
npm run lint
```

Release tags, when used, must match the version in `plugin.json`.
