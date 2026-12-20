import fs from "node:fs";
import path from "node:path";

const failures = [];
const root = process.cwd();
const packageJson = JSON.parse(fs.readFileSync("package.json", "utf8"));
const commands = packageJson.contributes?.commands ?? [];
const expectedCommands = [
  "aro-evolution.showStatus",
  "aro-evolution.runHealthCheck",
  "aro-evolution.inspectProposals",
];

function check(condition, message) {
  if (!condition) failures.push(message);
}

check(packageJson.version === "0.1.0", "package version must be 0.1.0");
check(packageJson.publisher === "UtopikPrompt", "publisher must be UtopikPrompt");
check(packageJson.engines?.vscode === "^1.111.0", "VS Code engine must be ^1.111.0");
check(packageJson.main === "./src/extension.js", "extension main path must be src/extension.js");
check(packageJson.devDependencies?.["@vscode/vsce"] === "^3.9.1", "vsce dev dependency must be ^3.9.1");
check(packageJson.activationEvents?.length === 1 && packageJson.activationEvents[0] === "*",
  "extension startup activation must be exactly *");
check(commands.length === 3, "manifest must contribute exactly three commands");
check(JSON.stringify(commands.map(({ command }) => command).sort()) === JSON.stringify(expectedCommands.sort()),
  "manifest command surface is not exact");
check(fs.existsSync(path.join(root, "package-lock.json")), "package-lock.json is required");
check(fs.existsSync(path.join(root, "README.md")), "README.md is required");
check(fs.existsSync(path.join(root, "docs/p1-extension-shell.md")), "P1 shell documentation is required");

const source = fs.readFileSync("src/extension.js", "utf8");
check(!/\b(globalState|workspaceState|memento)\b/.test(source), "extension must not access memento state");
check(!/\b(fetch|https?:|axios|WebSocket|child_process)\b/.test(source), "extension must not make external calls");
check(!/\b(MCP|Management)\b/.test(source), "extension must not reference Management or operational MCP");

const vscodeIgnore = fs.readFileSync(".vscodeignore", "utf8");
for (const exclusion of ["test/**", "docs/**", "scripts/**", "node_modules/**"]) {
  check(vscodeIgnore.split(/\r?\n/).includes(exclusion), `.vscodeignore must exclude ${exclusion}`);
}
for (const module of ["mcp", "memory", "knowledge", "fine-tun", "release", "readiness"]) {
  check(vscodeIgnore.includes(`*${module}*`), `.vscodeignore must exclude operational ${module} modules`);
}

if (failures.length) {
  for (const failure of failures) console.error(failure);
  process.exit(1);
}

console.log("Validated P1 extension shell governance and packaging contract.");
