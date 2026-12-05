import fs from "node:fs";

const manifest = JSON.parse(fs.readFileSync("package.json", "utf8"));
const agents = manifest.contributes?.chatAgents ?? [];

for (const agent of agents) {
  if (!fs.existsSync(agent.path)) {
    console.error(`Missing agent: ${agent.path}`);
    process.exit(1);
  }
}

console.log(`Validated ${agents.length} contributed agents.`);
