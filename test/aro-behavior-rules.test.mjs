import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const agentDirectory = path.join("com.github.copilot", "agents");
const agentPath = path.join(agentDirectory, "Aro.agent.md");
const agentPaths = fs.readdirSync(agentDirectory)
  .filter((entry) => entry.endsWith(".agent.md"))
  .map((entry) => path.join(agentDirectory, entry));

test("Aro ownership remains in the management repository", () => {
  const readme = fs.readFileSync("README.md", "utf8").replace(/\s+/g, " ");

  assert.equal(fs.existsSync(agentPath), false, "The worker plugin must not ship Aro");
  assert.equal(
    fs.existsSync(path.join(agentDirectory, "PreflightJudge.agent.md")),
    false,
    "The worker plugin must not ship the Preflight Judge",
  );
  assert.equal(
    fs.existsSync(path.join(agentDirectory, "QualityJudge.agent.md")),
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

test("workers do not depend on Aro routing or the retired NO_RIGHT_FIT workflow", () => {
  for (const workerPath of agentPaths) {
    const source = fs.readFileSync(workerPath, "utf8");
    assert.doesNotMatch(
      source,
      /\bAro\b|NO_RIGHT_FIT|aroGetModelPolicy/,
      `${workerPath} must remain caller-neutral and independently installable`,
    );
  }
});

test("README and agent-request template remain neutral about retired routing workflows", () => {
  const readme = fs.readFileSync("README.md", "utf8");
  const template = fs.readFileSync(".github/ISSUE_TEMPLATE/agent-request.yml", "utf8");

  assert.doesNotMatch(readme, /NO_RIGHT_FIT|Generalist fallback|aroGetModelPolicy|Routing Insights/);
  assert.match(template, /^description:\s*Request a missing or improved agent$/m);
  assert.match(template, /^title:\s*"\[Agent Request\] "$/m);
  assert.doesNotMatch(template, /\bAro\b|NO_RIGHT_FIT/);
});
