import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const {
  MAX_PROPOSALS,
  PROPOSAL_BINDING,
  createShellState,
} = require("../src/shellState.js");
const {
  auditUri,
  isAuditUri,
  renderAudit,
} = require("../src/shellAudit.js");
const extension = require("../src/extension.js");

test("default shell is healthy, inactive, immutable, and empty", () => {
  const state = createShellState();
  assert.equal(state.operationalMode, "inactive");
  assert.equal(state.health, "healthy");
  assert.deepEqual(state.proposals, []);
  assert.ok(Object.isFrozen(state));
  assert.ok(Object.isFrozen(state.proposals));
});

test("valid proposal metadata is bounded and preserves exact bindings", () => {
  const proposals = Array.from({ length: MAX_PROPOSALS }, (_, index) => ({
    id: `proposal-${index}`,
    ...PROPOSAL_BINDING,
  }));
  const state = createShellState({ schemaVersion: "1.0.0", proposals });
  assert.equal(state.health, "healthy");
  assert.equal(state.proposals.length, MAX_PROPOSALS);
  assert.equal(state.operationalMode, "inactive");
});

test("oversized, malformed, and future metadata quarantine with zero values", () => {
  const proposals = Array.from({ length: MAX_PROPOSALS + 1 }, (_, index) => ({
    id: `proposal-${index}`,
    ...PROPOSAL_BINDING,
  }));
  for (const metadata of [
    null,
    {},
    { schemaVersion: "2.0.0", proposals: [] },
    { schemaVersion: "1.0.0", proposals },
    { schemaVersion: "1.0.0", proposals: [{ id: "bad" }] },
  ]) {
    const state = createShellState(metadata);
    assert.equal(state.health, "degraded");
    assert.equal(state.operationalMode, "inactive");
    assert.equal(state.quarantine.active, true);
    assert.equal(state.quarantine.mutation, "forbidden");
    assert.equal(state.quarantine.migration, "forbidden");
    assert.equal(state.quarantine.repair, "forbidden");
    assert.deepEqual(state.proposals, []);
  }
});

test("audit content is immutable view data with no persistence", () => {
  const Uri = { parse(value) { return new URL(value); } };
  const uri = auditUri(Uri, "proposals");
  assert.equal(uri.protocol, "audit:");
  assert.equal(uri.hostname, "aro-evolution");
  assert.equal(isAuditUri({ scheme: uri.protocol.slice(0, -1), authority: uri.hostname }), true);
  const content = JSON.parse(renderAudit("proposals", createShellState()));
  assert.equal(content.immutable, true);
  assert.equal(content.persisted, false);
});

test("activation registers exactly the three read-only commands", async () => {
  const subscriptions = [];
  const registrations = new Map();
  const Uri = { parse(value) { return { value, scheme: "audit", authority: "aro-evolution", path: `/${value.split("/").at(-1)}` }; } };
  const vscode = {
    Uri,
    commands: {
      registerCommand(id, handler) {
        registrations.set(id, handler);
        return { id };
      },
    },
    workspace: {
      registerTextDocumentContentProvider(scheme) {
        return { scheme };
      },
      async openTextDocument(uri) {
        return { uri };
      },
    },
    window: {
      async showTextDocument(document, options) {
        return { document, options };
      },
    },
  };

  extension.activate({ subscriptions }, vscode);
  assert.deepEqual([...registrations.keys()], Object.values(extension.COMMANDS));
  assert.equal(subscriptions.length, 4);
  const health = await registrations.get(extension.COMMANDS.runHealthCheck)();
  assert.equal(health.operationalMode, "inactive");
  assert.deepEqual(await registrations.get(extension.COMMANDS.inspectProposals)(), []);
});
