import fs from "node:fs";
import path from "node:path";

const pluginSchema = "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json";
const agentsDirectory = "com.github.copilot/agents";
const manifest = JSON.parse(fs.readFileSync("plugin.json", "utf8"));
const failures = [];
const copilotIcon = manifest.extensions?.["com.github.copilot"]?.icon;
const catalogPath = "aro.catalog.json";
const catalog = fs.existsSync(catalogPath)
  ? JSON.parse(fs.readFileSync(catalogPath, "utf8"))
  : null;

const allowedManifestKeys = new Set([
  "$schema",
  "name",
  "version",
  "description",
  "author",
  "homepage",
  "repository",
  "license",
  "keywords",
  "extensions",
]);

if (manifest.$schema !== pluginSchema) {
  failures.push(`plugin.json must use ${pluginSchema}`);
}
if (!/^(?!.*(?:--|\.\.))[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$/.test(manifest.name ?? "")) {
  failures.push("plugin.json name does not satisfy Agent Plugins 1.0 constraints");
}
for (const key of Object.keys(manifest)) {
  if (!allowedManifestKeys.has(key)) {
    failures.push(`Unsupported plugin.json field: ${key}`);
  }
}
if (typeof copilotIcon !== "string" || !copilotIcon.startsWith("./")) {
  failures.push("Copilot extension icon must be a plugin-relative path");
} else {
  const iconPath = path.resolve(copilotIcon);
  if (
    iconPath !== path.resolve("com.github.copilot/icon.png") ||
    !fs.existsSync(iconPath) ||
    !fs.statSync(iconPath).isFile()
  ) {
    failures.push("Copilot extension icon is missing or does not use the standard Aro path");
  }
}

const agents = fs.existsSync(agentsDirectory)
  ? fs.readdirSync(agentsDirectory)
    .filter((entry) => entry.endsWith(".agent.md"))
    .map((entry) => path.join(agentsDirectory, entry))
  : [];

if (agents.length === 0) {
  failures.push(`No agent files found in ${agentsDirectory}`);
}
if (!catalog || catalog.schemaVersion !== "1.0.0") {
  failures.push("Missing aro.catalog.json schemaVersion 1.0.0");
} else {
  if (catalog.resourceType !== "specialist") failures.push("Catalog resourceType must be specialist");
  if (catalog.topK !== 5 || catalog.lazyLoad !== true) failures.push("Catalog discovery must use lazy top-k=5");
  if (catalog.activation !== "discovery-only") failures.push("Catalog activation must remain discovery-only");
  if (catalog.contractLifecycle?.state !== "compatible"
    || catalog.contractLifecycle?.compatibility !== "preserved"
    || catalog.contractLifecycle?.legacyTopK !== "read-warn-clamp"
    || JSON.stringify(catalog.contractLifecycle?.states)
      !== JSON.stringify(["announced", "compatible", "restricted", "retired", "withdrawn"])) {
    failures.push("Catalog contract lifecycle metadata must be exact and compatibility-preserving");
  }
  if (catalog.migration?.automaticActivation !== "removed"
    || catalog.migration?.directMutation !== "removed"
    || catalog.migration?.proposalApplication !== "requires-explicit-human-and-release-gates"
    || catalog.migration?.compatibilityWindow !== "current-supported-contract"
    || catalog.migration?.newActivation !== "restricted"
    || catalog.migration?.retirementStatus !== "pending"
    || catalog.migration?.retirementApproval !== "required"
    || catalog.migration?.withdrawal !== "old-artifacts-withdrawn-only-after-retirement-approval"
    || catalog.migration?.monitoring !== "required") {
    failures.push("Catalog migration metadata must remove automatic/direct activation and preserve retirement controls");
  }
  if (!Array.isArray(catalog.resources) || catalog.resources.length !== agents.length) {
    failures.push("Catalog resources must cover every specialist manifest");
  }
  for (const resource of catalog.resources ?? []) {
    if (!resource.id || !resource.version || !resource.compatibility || !resource.definitionUri) {
      failures.push(`Incomplete specialist catalog resource: ${resource.id ?? "<unknown>"}`);
    }
  }
}

const UNSUPPORTED_COPILOT_KEYS = /^(aro\.group|argument-hint|agents|handoffs|advancedOptions):/m;

for (const agentPath of agents) {
  const text = fs.readFileSync(agentPath, "utf8");
  const frontmatter = text.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? "";
  const body = text.slice(text.indexOf("\n---", 4) + 4);

  if (!/^name:\s*\S/m.test(frontmatter)) failures.push(`Missing name frontmatter in ${agentPath}`);
  if (!/^description:\s*\S/m.test(frontmatter)) failures.push(`Missing description frontmatter in ${agentPath}`);
  if (UNSUPPORTED_COPILOT_KEYS.test(frontmatter)) failures.push(`Unsupported Copilot frontmatter key in ${agentPath}`);
  if (!/^target:\s*github-copilot/m.test(frontmatter)) failures.push(`Missing Copilot target in ${agentPath}`);
  if (!/\.agent\.md$/i.test(agentPath)) failures.push(`Agent path must use .agent.md: ${agentPath}`);
  if (!/^user-invocable:\s*false/m.test(frontmatter)) failures.push(`Subagent worker must set user-invocable false: ${agentPath}`);
  if (!/^disable-model-invocation:\s*false/m.test(frontmatter)) failures.push(`Subagent worker must allow delegation: ${agentPath}`);
  if (/orchestrator/i.test(body)) failures.push(`"Orchestrator" wording in ${agentPath}; the dispatcher is Aro`);
}

if (fs.existsSync("agents")) {
  failures.push("Legacy root agents/ directory must be moved to com.github.copilot/agents");
}

if (failures.length > 0) {
  for (const failure of failures) console.error(failure);
  process.exit(1);
}

console.log(`Validated plugin manifest and ${agents.length} Copilot agents.`);
