import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const agentsDirectory = path.join(root, "com.github.copilot", "agents");
const agentPaths = fs.readdirSync(agentsDirectory)
  .filter((entry) => entry.endsWith(".agent.md"))
  .map((entry) => path.join(agentsDirectory, entry));
const azureDevOpsAgent = fs.readFileSync(
  path.join(agentsDirectory, "AzureDevOpsSpecialist.agent.md"),
  "utf8",
);
const webResearcherAgent = fs.readFileSync(
  path.join(agentsDirectory, "WebResearcher.agent.md"),
  "utf8",
);

test("every plugin worker reroutes missing tools to its caller", () => {
  for (const agentPath of agentPaths) {
    const source = fs.readFileSync(agentPath, "utf8");
    assert.match(source, /## Missing Tool Handoff/, `${agentPath} is missing the handoff contract`);
    assert.match(
      source,
      /do not complain to the user or simulate completion/,
      `${agentPath} may report a missing tool before rerouting`,
    );
    assert.match(
      source,
      /`REROUTE: missing tool=\[tool-name\], partial evidence=\[evidence-summary\]` directly to the caller/,
      `${agentPath} is missing the structured caller reroute payload`,
    );
    assert.match(
      source,
      /Continue to report genuine authentication, authorization, service, and environmental failures as blockers/,
      `${agentPath} must preserve genuine non-routing blockers`,
    );
  }
});

test("AzureDevOpsSpecialist returns reroute request for missing tools", () => {
  const normalizedAgent = azureDevOpsAgent.replace(/\s+/g, " ");
  assert.match(
    normalizedAgent,
    /If a required `ado-remote-mcp` tool is absent during execution, return a structured reroute request to the caller/,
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
    /If a required tool is absent during execution, return a structured reroute request to the caller/,
  );
  assert.match(
    webResearcherAgent,
    /`REROUTE: missing tool=\[tool-name\], partial evidence=\[evidence-summary\]`/,
  );
  assert.match(
    normalizedAgent,
    /Report the missing tool and partial evidence directly to the caller as an explicit limitation/,
  );
  assert.match(
    normalizedAgent,
    /Missing runtime tools or an unreachable service are blockers, not permission to use shell commands/,
  );
  assert.match(
    normalizedAgent,
    /If no SearXNG search tool is exposed, return a structured reroute request to the caller for the missing tool/,
  );
});
