import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const manifest = JSON.parse(
  fs.readFileSync(path.join(root, "package.json"), "utf8"),
);
const azureDevOpsAgent = fs.readFileSync(
  path.join(root, "agents", "AzureDevOpsSpecialist.agent.md"),
  "utf8",
);
const webResearcherAgent = fs.readFileSync(
  path.join(root, "agents", "WebResearcher.agent.md"),
  "utf8",
);

test("every contributed worker reroutes missing tools to Aro", () => {
  for (const agent of manifest.contributes.chatAgents) {
    const source = fs.readFileSync(path.join(root, agent.path), "utf8");
    assert.match(source, /## Missing Tool Handoff/, `${agent.path} is missing the handoff contract`);
    assert.match(
      source,
      /do not complain to the user or simulate completion/,
      `${agent.path} may report a missing tool before rerouting`,
    );
    assert.match(
      source,
      /`REROUTE: missing tool=\[tool-name\], partial evidence=\[evidence-summary\]` to Aro/,
      `${agent.path} is missing the structured reroute payload`,
    );
    assert.match(
      source,
      /Continue to report genuine authentication, authorization, service, and environmental failures as blockers/,
      `${agent.path} must preserve genuine non-routing blockers`,
    );
  }
});

test("AzureDevOpsSpecialist returns reroute request for missing tools", () => {
  const normalizedAgent = azureDevOpsAgent.replace(/\s+/g, " ");
  assert.match(
    azureDevOpsAgent,
    /If a required `ado-remote-mcp` tool is absent during execution, return a structured reroute request to Aro/,
  );
  assert.match(
    azureDevOpsAgent,
    /`REROUTE: missing tool=\[tool-name\], partial evidence=\[evidence-summary\]`/,
  );
  assert.match(
    normalizedAgent,
    /Do not ask the user to expose the tool or simulate completion/,
  );
  assert.doesNotMatch(
    azureDevOpsAgent,
    /say that enabling or exposing the Azure DevOps MCP tool in the active runtime is the remedy/,
  );
});

test("WebResearcher returns reroute request for missing tools", () => {
  const normalizedAgent = webResearcherAgent.replace(/\s+/g, " ");
  assert.match(
    normalizedAgent,
    /If a required tool is absent during execution, return a structured reroute request to Aro/,
  );
  assert.match(
    webResearcherAgent,
    /`REROUTE: missing tool=\[tool-name\], partial evidence=\[evidence-summary\]`/,
  );
  assert.match(
    normalizedAgent,
    /Do not return BLOCKED for missing tools that could be available in another exposed agent/,
  );
  assert.doesNotMatch(
    webResearcherAgent,
    /mark search-dependent work BLOCKED with that missing capability/,
  );
});