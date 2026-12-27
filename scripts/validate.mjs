import fs from "node:fs";
import path from "node:path";

const pluginSchema = "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json";
const agentsDirectory = "com.github.copilot/agents";
const manifest = JSON.parse(fs.readFileSync("plugin.json", "utf8"));
const failures = [];
const copilotIcon = manifest.extensions?.["com.github.copilot"]?.icon;
const modelPolicyDomains = new Set([
  "Product",
  "Experience",
  "Architecture",
  "Code",
  "Infrastructure",
  "Data",
  "AI",
  "Security",
  "Research",
  "Content",
  "Coordination",
]);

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

const UNSUPPORTED_COPILOT_KEYS = /^(aro\.group|argument-hint|agents|handoffs|advancedOptions):/m;

for (const agentPath of agents) {
  const text = fs.readFileSync(agentPath, "utf8");
  const frontmatter = text.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? "";
  const body = text.slice(text.indexOf("\n---", 4) + 4);

  if (!/^name:\s*\S/m.test(frontmatter)) failures.push(`Missing name frontmatter in ${agentPath}`);
  if (!/^description:\s*\S/m.test(frontmatter)) failures.push(`Missing description frontmatter in ${agentPath}`);
  const modelPolicyDomain = frontmatter.match(/^modelPolicyDomain:\s*(\S+)\s*$/m)?.[1];
  if (!modelPolicyDomain) {
    failures.push(`Missing modelPolicyDomain frontmatter in ${agentPath}`);
  } else if (!modelPolicyDomains.has(modelPolicyDomain)) {
    failures.push(`Invalid modelPolicyDomain frontmatter in ${agentPath}: ${modelPolicyDomain}`);
  }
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
