import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const manifest = JSON.parse(fs.readFileSync("package.json", "utf8"));
const expectedCommands = [
  "aro-evolution.showStatus",
  "aro-evolution.runHealthCheck",
  "aro-evolution.inspectProposals",
];

test("P1 manifest is packageable and has the exact read-only command surface", () => {
  assert.equal(manifest.version, "0.1.0");
  assert.equal(manifest.publisher, "UtopikPrompt");
  assert.equal(manifest.engines.vscode, "^1.111.0");
  assert.equal(manifest.devDependencies["@vscode/vsce"], "^3.9.1");
  assert.deepEqual(manifest.activationEvents, ["*"]);
  assert.deepEqual(manifest.contributes.commands.map(({ command }) => command), expectedCommands);
  assert.equal(manifest.scripts.package, "vsce package");
});

test("packaging excludes operational and development-only material", () => {
  const ignore = fs.readFileSync(".vscodeignore", "utf8");
  for (const pattern of [
    "test/**",
    "docs/**",
    "scripts/**",
    "package-lock.json",
    "**/*mcp*/**",
    "**/*memory*/**",
    "**/*knowledge*/**",
    "**/*fine-tun*/**",
    "**/*release*/**",
    "**/*readiness*/**",
  ]) {
    assert.match(ignore, new RegExp(pattern.replaceAll("*", "\\*").replaceAll("/", "\\/")));
  }
});
