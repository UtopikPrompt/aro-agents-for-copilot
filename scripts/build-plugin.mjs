import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const output = path.join(root, "dist", "plugin");
const sourceSkills = path.resolve(root, "..", "aro-skills-for-copilot", "skills");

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

if (fs.existsSync(sourceSkills)) {
  fs.cpSync(sourceSkills, path.join(output, "skills"), { recursive: true });
}

console.log(`Built agent plugin at ${output}`);
