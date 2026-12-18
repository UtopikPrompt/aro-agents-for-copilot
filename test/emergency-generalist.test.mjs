import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const agentsDirectory = path.join(root, "com.github.copilot", "agents");
const emergencyPath = path.join(agentsDirectory, "EmergencyGeneralist.agent.md");
const aroPath = path.join(agentsDirectory, "Aro.agent.md");
const githubIssuesPath = path.join(agentsDirectory, "GitHubIssuesAndProjectsSpecialist.agent.md");

test("Emergency Generalist is a canonical last-resort worker", () => {
  assert.ok(fs.existsSync(emergencyPath), "EmergencyGeneralist.agent.md must exist");
  const source = fs.readFileSync(emergencyPath, "utf8");

  assert.match(source, /^name:\s*"Aro · Emergency Generalist"/m);
  assert.match(source, /target:\s*github-copilot/);
  assert.match(source, /user-invocable:\s*false/);
  assert.match(source, /disable-model-invocation:\s*false/);
  assert.match(source, /tools:\s*\[ read, search, edit, execute, todo, github\/\* \]/);
  assert.match(source, /Last-resort/i);
  assert.match(source, /never preempt routine specialist work/i);
  assert.match(source, /NO_RIGHT_FIT/i);
});

test("Emergency Generalist preserves repository worker contracts", () => {
  const source = fs.readFileSync(emergencyPath, "utf8");

  assert.match(source, /resolve the exact authorized original file path and apply the change directly to that file/);
  assert.match(source, /never copy or duplicate.*edit the copy/is);
  assert.match(source, /Before implementing any non-trivial change, Aro and every dispatched worker must check whether a similar capability or pattern already exists in the project/);
  assert.match(source, /follow the repository-native implementation where appropriate/);
  assert.match(source, /REROUTE: missing tool=\[tool-name\], partial evidence=\[evidence-summary\]/);
});

test("Aro routes through aroGetModelPolicy and Emergency Generalist only last resort", () => {
  const aro = fs.readFileSync(aroPath, "utf8");

  assert.match(aro, /aroGetModelPolicy/);
  assert.match(aro, /Before every worker invocation, call `aroGetModelPolicy` and follow the routing matrix/i);
  assert.match(aro, /Aro · Emergency Generalist/i);
  assert.match(aro, /Never route routine work to Emergency Generalist merely because it has broad tools/i);
  assert.match(aro, /Aro · GitHub Issues and Projects Specialist/i);
});

test("NO_RIGHT_FIT payload is structured and privacy-safe", () => {
  const source = fs.readFileSync(emergencyPath, "utf8");

  assert.match(source, /NO_RIGHT_FIT: requested_task=<sanitized task>/);
  assert.match(source, /"requested_task"/);
  assert.match(source, /"attempted_specialists"/);
  assert.match(source, /"searched_specialists"/);
  assert.match(source, /"suggested_role"/);
  assert.match(source, /"dedup_key"/);
  assert.match(source, /"target_repository": "UtopikPrompt\/aro-agents-for-copilot"/);
  assert.match(source, /Exclude secrets, credentials, access tokens/i);
  assert.match(source, /\[REDACTED:SECRET\]/);
  assert.match(source, /\[REDACTED:PERSON\]/);
  assert.match(source, /\[REDACTED:PATH\]/);
  assert.match(source, /Build `dedup_key` only from normalized task category/i);
  assert.match(source, /do not create a second issue/i);
});

test("NO_RIGHT_FIT uses a post-work review popup/flow and approved filing", () => {
  const aro = fs.readFileSync(aroPath, "utf8");
  const emergency = fs.readFileSync(emergencyPath, "utf8");
  const githubIssues = fs.readFileSync(githubIssuesPath, "utf8");

  assert.match(aro, /Post-Work Missing-Agent Report Review/i);
  assert.match(aro, /post-work popup\/flow/i);
  assert.match(aro, /Do not create, file, or comment automatically/i);
  assert.match(emergency, /Post-Work Missing-Agent Report Review/i);
  assert.match(emergency, /return a review-ready record to Aro/i);
  assert.match(githubIssues, /post-work\s*\n?missing-agent report review popup\/flow/i);
  assert.match(githubIssues, /Only create a missing-agent issue after Aro has completed the post-work/i);
});

test("missing-agent reports route only to Aro Management repository", () => {
  const aro = fs.readFileSync(aroPath, "utf8");
  const emergency = fs.readFileSync(emergencyPath, "utf8");
  const githubIssues = fs.readFileSync(githubIssuesPath, "utf8");

  assert.match(aro, /UtopikPrompt\/aro-agents-for-copilot/);
  assert.match(emergency, /UtopikPrompt\/aro-agents-for-copilot/);
  assert.match(githubIssues, /target_repository` to be exactly\s*`?UtopikPrompt\/aro-agents-for-copilot/i);
  assert.match(githubIssues, /Never create the report in the current repository merely because it was the open checkout/i);
  assert.match(githubIssues, /deduplication key and title/i);
});

test("management review UI contract is documented with non-silent issue routing", () => {
  const readme = fs.readFileSync(path.join(root, "README.md"), "utf8");

  assert.match(readme, /Requests page/i);
  assert.match(readme, /Routing\s+Insights/i);
  assert.match(readme, /review, edit, suppress, defer/i);
  assert.match(readme, /explicit issue-draft/i);
  assert.match(readme, /never creates or submits an issue silently/i);
});
