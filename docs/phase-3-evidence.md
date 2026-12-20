# Phase 3 Agents Catalog Evidence

**Status:** GO for Phase 3 evidence.

- The specialist catalog remains lazy, top-k=5, and versioned; legacy 6-10 is warned and clamped.
- Activation is `discovery-only`.
- Automatic activation and direct proposal mutation migration metadata is removed.
- The 3,000-resource scale test remains bounded and does not load the full
  catalog into model context.

Validation:

- `npm test`
  - PASS: 45 tests, 0 failures.
- `npm run lint`
  - PASS: `Validated plugin manifest and 42 Copilot agents.`

P0 files remain modified, unstaged, and uncommitted. No commit, push, or
activation was performed.
