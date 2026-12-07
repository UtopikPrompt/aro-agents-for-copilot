import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const output = path.join(root, "dist", "plugin");
const sourceSkills = path.resolve(root, "..", "aro-skills-for-copilot", "skills");
const sourceManagementAgents = path.resolve(root, "..", "aro-mgmt-for-copilot", "agents");

fs.rmSync(output, { recursive: true, force: true });
fs.cpSync(path.join(root, "plugin.json"), path.join(output, "plugin.json"));

const agentsOutput = path.join(output, "com.github.copilot", "agents");
fs.mkdirSync(agentsOutput, { recursive: true });
for (const entry of fs.readdirSync(path.join(root, "agents"))) {
  if (!entry.endsWith(".agent.md")) continue;
  fs.copyFileSync(
    path.join(root, "agents", entry),
    path.join(agentsOutput, entry),
  );
}

for (const entry of ["Aro.agent.md", "AroJudge.agent.md"]) {
  const source = path.join(sourceManagementAgents, entry);
  if (!fs.existsSync(source)) {
    throw new Error(`Missing canonical Management agent: ${source}`);
  }
  fs.copyFileSync(source, path.join(agentsOutput, entry));
}

if (fs.existsSync(sourceSkills)) {
  fs.cpSync(sourceSkills, path.join(output, "skills"), { recursive: true });
}

console.log(`Built agent plugin at ${output}`);
