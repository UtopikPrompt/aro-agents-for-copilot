import fs from "node:fs";

const semverPattern = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/;
const bump = process.argv.find((arg) => ["--patch", "--minor", "--major"].includes(arg))?.slice(2);
if (!bump) {
  console.error("Usage: npm run bump -- --patch|--minor|--major");
  process.exit(1);
}

const plugin = JSON.parse(fs.readFileSync("plugin.json", "utf8"));
const pkg = JSON.parse(fs.readFileSync("package.json", "utf8"));
const lock = JSON.parse(fs.readFileSync("package-lock.json", "utf8"));
if (!semverPattern.test(plugin.version) || plugin.version !== pkg.version) {
  throw new Error("plugin.json and package.json must contain the same exact SemVer before bumping.");
}

const [major, minor, patch] = plugin.version.split("+")[0].split("-")[0].split(".").map(Number);
const next = bump === "major"
  ? `${major + 1}.0.0`
  : bump === "minor"
    ? `${major}.${minor + 1}.0`
    : `${major}.${minor}.${patch + 1}`;

plugin.version = next;
pkg.version = next;
lock.version = next;
if (lock.packages?.[""]) lock.packages[""].version = next;

fs.writeFileSync("plugin.json", `${JSON.stringify(plugin, null, 2)}\n`);
fs.writeFileSync("package.json", `${JSON.stringify(pkg, null, 2)}\n`);
fs.writeFileSync("package-lock.json", `${JSON.stringify(lock, null, 2)}\n`);
console.log(next);
