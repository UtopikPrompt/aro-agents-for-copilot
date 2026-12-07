import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const manifest = JSON.parse(fs.readFileSync("package.json", "utf8"));

test("every contributed agent exists", () => {
  const agents = manifest.contributes?.chatAgents ?? [];
  assert.ok(agents.length > 0);
  assert.ok(!agents.some((agent) => /\/Aro(?:Judge)?\.agent\.md$/.test(agent.path)));

  for (const agent of agents) {
    assert.ok(fs.existsSync(path.resolve(agent.path)), `Missing ${agent.path}`);
    const id = path.basename(agent.path).replace(/\.agent\.md$/i, "");
    assert.doesNotMatch(id, /^(Code|Gov|Infra)[A-Z]/, `${id} retains a category prefix`);
    assert.equal(agent.when, `!aroMgmt.agentDisabled.${id}`);
  }
});

test("worker display names are unique and do not use category prefixes", () => {
  const agents = manifest.contributes?.chatAgents ?? [];
  const names = agents.map((agent) => {
    const source = fs.readFileSync(path.resolve(agent.path), "utf8");
    const name = source.match(/^name:\s*[\"']?(.+?)[\"']?\s*$/m)?.[1]?.trim();
    assert.ok(name, `Missing display name in ${agent.path}`);
    assert.doesNotMatch(name, /^(Code|Gov|Infra)[A-Z]/, `${name} retains a category prefix`);
    return name;
  });

  assert.equal(new Set(names).size, names.length, "Agent display names must be unique");
});

test("agent extension declares its skill and Copilot dependencies", () => {
  assert.deepEqual(
    manifest.extensionDependencies,
    ["UtopikPrompt.aro-skills-for-copilot", "GitHub.copilot-chat"]
  );
});
