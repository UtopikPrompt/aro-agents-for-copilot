import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const manifest = JSON.parse(fs.readFileSync("package.json", "utf8"));

test("every contributed agent exists", () => {
  const agents = manifest.contributes?.chatAgents ?? [];
  assert.ok(agents.length > 0);

  for (const agent of agents) {
    assert.ok(fs.existsSync(path.resolve(agent.path)), `Missing ${agent.path}`);
  }
});

test("agent extension declares its skill and Copilot dependencies", () => {
  assert.deepEqual(
    manifest.extensionDependencies,
    ["UtopikPrompt.aro-skills-for-copilot", "GitHub.copilot-chat"]
  );
});
