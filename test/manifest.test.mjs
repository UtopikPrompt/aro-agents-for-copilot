import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const manifest = JSON.parse(fs.readFileSync("package.json", "utf8"));

const ALWAYS_ENABLED_AGENT_IDS = ["Aro"];

test("every contributed agent exists", () => {
  const agents = manifest.contributes?.chatAgents ?? [];
  assert.ok(agents.length > 0);
  assert.ok(
    agents.some((agent) => agent.path === "./agents/AroJudge.agent.md"),
    "AroJudge must be contributed",
  );

  for (const agent of agents) {
    assert.ok(fs.existsSync(path.resolve(agent.path)), `Missing ${agent.path}`);
    const id = path.basename(agent.path).replace(/\.agent\.md$/i, "");
    if (ALWAYS_ENABLED_AGENT_IDS.includes(id)) {
      assert.equal(agent.when, undefined, `${id} must not be disableable`);
    } else {
      assert.equal(agent.when, `!aroMgmt.agentDisabled.${id}`);
    }
  }
});

test("agent extension declares its skill and Copilot dependencies", () => {
  assert.deepEqual(
    manifest.extensionDependencies,
    ["UtopikPrompt.aro-skills-for-copilot", "GitHub.copilot-chat"]
  );
});
