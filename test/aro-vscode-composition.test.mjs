import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const launchPath = ".vscode/launch.json";
const launch = JSON.parse(fs.readFileSync(launchPath, "utf8"));

test("primary VS Code launch starts both sibling extensions", () => {
  const combined = launch.configurations.find(
    (entry) => entry.name === "Debug Aro Management + Plus",
  );

  assert.ok(combined, "Missing the single Management + Plus launch");
  assert.equal(combined.type, "extensionHost");
  assert.ok(combined.args.includes(
    "--extensionDevelopmentPath=${workspaceFolder}/../aro-mgmt-for-copilot",
  ));
  assert.ok(combined.args.includes(
    "--extensionDevelopmentPath=${workspaceFolder}/../aro-plus-for-copilot",
  ));
});

test("Aro Plus manifest activates at startup without changing its inactive state", () => {
  const plusManifest = JSON.parse(
    fs.readFileSync("../aro-plus-for-copilot/package.json", "utf8"),
  );

  assert.ok(plusManifest.activationEvents.includes("onStartupFinished"));
  assert.ok(plusManifest.contributes.commands.length > 0);
  assert.equal(plusManifest.contributes.views, undefined);
});

test("Aro VS Code launch configuration has no machine-specific paths", () => {
  const source = JSON.stringify(launch);
  assert.doesNotMatch(source, /(?:^|["'])\/(?:home|Users|Users\/[^/]+)\//);
  assert.doesNotMatch(source, /[A-Za-z]:[\\/]/);
});
