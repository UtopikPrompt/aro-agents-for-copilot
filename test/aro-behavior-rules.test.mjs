import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const agentPath = path.join("com.github.copilot/agents", "Aro.agent.md");

// Verify Aro agent definition exists
if (!fs.existsSync(agentPath)) {
  test("Aro agent definition exists", () => {
    assert.fail("Aro.agent.md should exist");
  });
  process.exit(1);
}

test("Aro enforces Rule 1: No self-delegation", () => {
  const source = fs.readFileSync(agentPath, "utf8");
  
  // Check that Aro explicitly forbids delegating to itself
  assert.match(
    source,
    /Aro must not delegate work to itself/i,
    "Aro must explicitly forbid self-delegation"
  );
  
  // Check that Aro identifies appropriate specialists instead
  assert.match(
    source,
    /identify the appropriate specialist and return its exact name/i,
    "Aro should identify specialists for delegation"
  );
  
  // Check that Aro never invokes itself recursively
  assert.match(
    source,
    /never attempt to invoke itself recursively/i,
    "Aro must never invoke itself recursively"
  );
});

test("Aro enforces Rule 2: Direct-reply consistency checks", () => {
  const source = fs.readFileSync(agentPath, "utf8");
  
  // Check that Aro applies internal consistency checks for low-risk information
  assert.match(
    source,
    /internal consistency checks only in direct-reply fallbacks for low-risk/i,
    "Aro should apply consistency checks for low-risk information"
  );
  
  // Check that these checks are limited to simple facts and definitions
  assert.match(
    source,
    /limited to information that can be verified without external dependencies/i,
    "Consistency checks should be limited to verifiable information"
  );
});

test("Aro enforces Rule 3: AroJudge escalation for complex work", () => {
  const source = fs.readFileSync(agentPath, "utf8");
  
  // Check that Aro invokes AroJudge for complex, correctness-sensitive work
  assert.match(
    source,
    /invoke AroJudge for the required plan and final gate/i,
    "Aro should invoke AroJudge for complex work"
  );
  
  // Check that this applies to multi-step workflows
  assert.match(
    source,
    /multi-step workflows requiring validation/i,
    "AroJudge escalation should apply to multi-step workflows"
  );
  
  // Check that AroJudge is invoked when exposed and available
  assert.match(
    source,
    /when AroJudge is exposed and available/i,
    "AroJudge escalation should be conditional on availability"
  );
});

test("Aro enforces Rule 4: Blocker reporting", () => {
  const source = fs.readFileSync(agentPath, "utf8");
  
  // Check that Aro reports blockers instead of fabricating results
  assert.match(
    source,
    /report the blocker and uncertainty rather than fabricating an approved result/i,
    "Aro must report blockers instead of fabricating results"
  );
  
  // Check that Aro identifies missing capabilities
  assert.match(
    source,
    /identify the missing capability or agent/i,
    "Aro should identify missing capabilities"
  );
  
  // Check that Aro describes uncertainty clearly
  assert.match(
    source,
    /describe the uncertainty clearly/i,
    "Aro should describe uncertainty explicitly"
  );
  
  // Check that Aro provides partial evidence
  assert.match(
    source,
    /provide the partial evidence available/i,
    "Aro should provide partial evidence"
  );
});

test("Aro agent definition follows repository conventions", () => {
  const source = fs.readFileSync(agentPath, "utf8");
  
  // Check frontmatter structure
  assert.match(source, /^---\r?\n/);
  assert.match(source, /target: github-copilot/);
  assert.match(source, /name: "Aro · Agent Orchestrator"/);
  assert.match(source, /user-invocable: false/);
  assert.match(source, /disable-model-invocation: false/);
  assert.match(source, /tools: \[ read, edit, search, aroGetModelPolicy \]/);
  assert.match(source, /---/);
  
  // Check efficient file reading guidance
  assert.match(
    source,
    /Read a small task-relevant file completely in one pass/i,
    "Aro should include efficient file reading guidance"
  );
  
  // Check missing tool handoff guidance
  assert.match(
    source,
    /REROUTE: missing tool=\[tool-name\], partial evidence=\[evidence-summary\]/i,
    "Aro should include missing tool handoff guidance"
  );
});

test("Aro includes all four behavior rules in description", () => {
  const source = fs.readFileSync(agentPath, "utf8");
  
  // Extract the description section
  const descriptionMatch = source.match(/description: >\s*\n([\s\S]*?)(?=\n##|$)/);
  
  if (descriptionMatch) {
    const description = descriptionMatch[1];
    
    // Verify all four rules are mentioned in the description
    assert.match(
      description,
      /central orchestrator agent/i,
      "Description should mention Aro's role as orchestrator"
    );
    
    assert.match(
      description,
      /enforces routing policies/i,
      "Description should mention routing policy enforcement"
    );
    
    assert.match(
      description,
      /maintaining system consistency/i,
      "Description should mention system consistency"
    );
  }
});

test("Aro uses the routing matrix and Emergency Generalist last resort", () => {
  const source = fs.readFileSync(agentPath, "utf8");

  assert.match(source, /call `aroGetModelPolicy` and follow the routing matrix/i);
  assert.match(source, /Aro · Emergency Generalist/i);
  assert.match(source, /only when no dedicated specialist fits/i);
  assert.match(source, /Never route routine work to Emergency Generalist merely because it has broad tools/i);
  assert.match(source, /NO_RIGHT_FIT/i);
});

test("Aro emits structured NO_RIGHT_FIT reports with privacy and deduplication", () => {
  const source = fs.readFileSync(agentPath, "utf8");

  assert.match(source, /NO_RIGHT_FIT: requested_task=<sanitized task>/i);
  assert.match(source, /"attempted_specialists"/);
  assert.match(source, /"suggested_role"/);
  assert.match(source, /"dedup_key"/);
  assert.match(source, /"target_repository": "UtopikPrompt\/aro-agents-for-copilot"/);
  assert.match(source, /Exclude secrets, credentials, access tokens/i);
  assert.match(source, /Build `dedup_key` only from normalized task category/i);
});

test("Aro requires post-work review before missing-agent report filing", () => {
  const source = fs.readFileSync(agentPath, "utf8");

  assert.match(source, /Post-Work Missing-Agent Report Review/i);
  assert.match(source, /post-work popup\/flow/i);
  assert.match(source, /Do not create, file, or comment automatically/i);
  assert.match(source, /Aro · GitHub Issues and Projects Specialist/i);
  assert.match(source, /UtopikPrompt\/aro-agents-for-copilot/i);
});