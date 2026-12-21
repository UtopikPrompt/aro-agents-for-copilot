import { spawn } from "node:child_process";
import { stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const currentRepository = path.resolve(scriptDirectory, "..");
const githubRepositories = path.resolve(currentRepository, "..");

export async function runRepositoryTests({
  roots = [
    {
      root: path.join(githubRepositories, "aro-mgmt-for-copilot"),
      testFiles: [
        "test/aro-plus-contract.test.mjs",
        "test/plusIntegration.test.mjs",
      ],
    },
    {
      root: path.join(githubRepositories, "aro-plus-for-copilot"),
      testFiles: [
        "test/aro-plus-contract.test.mjs",
        "test/commandBoundary.test.mjs",
        "test/phase7Readiness.test.mjs",
      ],
    },
  ],
  spawnProcess = spawn,
  stdio = "inherit",
} = {}) {
  const nodeExecutable = process.env.NODE || "node";
  const failures = [];

  for (const target of roots) {
    const root = typeof target === "string" ? target : target.root;
    const testFiles = typeof target === "string"
      ? ["test/*.test.mjs"]
      : target.testFiles;
    try {
      const packageDirectory = await stat(root);
      if (!packageDirectory.isDirectory()) throw new Error("not a directory");
    } catch {
      failures.push({ project: path.basename(root), status: "missing" });
      continue;
    }

    await new Promise((resolve) => {
      console.log(`\n[aro-composition] Testing ${path.basename(root)} contract suite (${root})`);
      const child = spawnProcess(nodeExecutable, ["--test", ...testFiles], {
        cwd: root,
        env: process.env,
        stdio,
      });

      child.on("error", (error) => {
        failures.push({ project: path.basename(root), status: "error", error });
        resolve();
      });
      child.on("exit", (status, signal) => {
        if (status !== 0) {
          failures.push({
            project: path.basename(root),
            status: signal ? `signal:${signal}` : `exit:${status}`,
          });
        }
        resolve();
      });
    });
  }

  if (failures.length > 0) {
    console.error("\n[aro-composition] Failures:");
    for (const failure of failures) {
      console.error(`- ${failure.project}: ${failure.status}`);
    }
    process.exitCode = 1;
    return 1;
  }

  console.log("\n[aro-composition] Management and Plus test suites passed.");
  return 0;
}

const isDirectRun = process.argv[1]
  && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  await runRepositoryTests();
}
