import fs from "node:fs";

const manifest = JSON.parse(fs.readFileSync("package.json", "utf8"));
const agents = manifest.contributes?.chatAgents ?? [];

const LOCAL_ONLY_KEYS = /^(argument-hint|agents|handoffs|advancedOptions):/m;

const failures = [];

for (const agent of agents) {
  if (!fs.existsSync(agent.path)) {
    failures.push(`Missing agent: ${agent.path}`);
    continue;
  }
  const text = fs.readFileSync(agent.path, "utf8");
  const frontmatter = text.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? "";
  const body = text.slice(text.indexOf("\n---", 4) + 4);

  if (!/^aro\.group:\s*\S/m.test(frontmatter)) {
    failures.push(`Missing aro.group frontmatter in ${agent.path}`);
  }
  if (LOCAL_ONLY_KEYS.test(frontmatter)) {
    failures.push(`Local-only frontmatter key in ${agent.path}`);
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
