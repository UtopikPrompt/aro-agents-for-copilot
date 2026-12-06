import fs from "node:fs";

const manifest = JSON.parse(fs.readFileSync("package.json", "utf8"));
const agents = manifest.contributes?.chatAgents ?? [];

const UNSUPPORTED_COPILOT_KEYS = /^(aro\.group|argument-hint|agents|handoffs|advancedOptions):/m;
const SUPPORTED_WORKER_KEYS = /^(target|name|description|tools|model|model-policy|reasoning-effort|skills|deferred-tool-loading|strict-tools-list|include-custom-instructions|github|user-invocable|disable-model-invocation|mcp-servers|hooks):/m;

const failures = [];

for (const agent of agents) {
  if (!fs.existsSync(agent.path)) {
    failures.push(`Missing agent: ${agent.path}`);
    continue;
  }
  const text = fs.readFileSync(agent.path, "utf8");
  const frontmatter = text.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? "";
  const body = text.slice(text.indexOf("\n---", 4) + 4);

  if (!/^name:\s*\S/m.test(frontmatter)) {
    failures.push(`Missing name frontmatter in ${agent.path}`);
  }
  if (!/^description:\s*\S/m.test(frontmatter)) {
    failures.push(`Missing description frontmatter in ${agent.path}`);
  }
  if (UNSUPPORTED_COPILOT_KEYS.test(frontmatter)) {
    failures.push(`Unsupported Copilot frontmatter key in ${agent.path}`);
  }
  if (!/^target:\s*github-copilot/m.test(frontmatter)) {
    failures.push(`Missing Copilot target in ${agent.path}`);
  }
  if (!/\.agent\.md$/i.test(agent.path)) {
    failures.push(`Agent path must use .agent.md: ${agent.path}`);
  }
  if (!/name:\s*\S/m.test(frontmatter)) {
    failures.push(`Missing name in ${agent.path}`);
  }
  if (!agent.path.includes("Aro.agent.md")
    && !/^user-invocable:\s*false/m.test(frontmatter)) {
    failures.push(`Subagent worker must set user-invocable false: ${agent.path}`);
  }
  if (!agent.path.includes("Aro.agent.md")
    && !/^disable-model-invocation:\s*false/m.test(frontmatter)) {
    failures.push(`Subagent worker must allow delegation: ${agent.path}`);
  }
  if (/orchestrator/i.test(body)) {
    failures.push(`"Orchestrator" wording in ${agent.path}; the dispatcher is Aro`);
  }
}

if (failures.length > 0) {
  for (const failure of failures) console.error(failure);
  process.exit(1);
}

console.log(`Validated ${agents.length} contributed agents.`);
