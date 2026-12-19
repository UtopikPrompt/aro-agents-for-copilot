import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const agentPath = path.join("com.github.copilot", "agents", "Aro.agent.md");

test("Aro ownership remains in the management repository", () => {
  const readme = fs.readFileSync("README.md", "utf8").replace(/\s+/g, " ");

  assert.equal(fs.existsSync(agentPath), false, "The worker plugin must not ship Aro");
  assert.equal(
    fs.existsSync(path.join("com.github.copilot", "agents", "PreflightJudge.agent.md")),
    false,
    "The worker plugin must not ship the Preflight Judge",
  );
  assert.equal(
    fs.existsSync(path.join("com.github.copilot", "agents", "QualityJudge.agent.md")),
    false,
    "The worker plugin must not ship the Quality Judge",
  );
  assert.match(
    readme,
    /Aro, the phase-specific Preflight and Quality Judges, and executable management tools are owned by \[Aro Management for Copilot\]/,
  );
  assert.match(
    readme,
    /The plugin supplies specialist workers/,
  );
});
