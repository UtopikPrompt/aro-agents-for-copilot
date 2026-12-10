import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const manifest = JSON.parse(fs.readFileSync("package.json", "utf8"));
const expectedWorkerNames = {
  AgentOptimizer: "Aro · Agent Optimizer",
  ArchitectureExpert: "Aro · Architecture Expert",
  ArchitectureRecordsSpecialist: "Aro · Architecture Records Specialist",
  AzureDevOpsSpecialist: "Aro · Azure DevOps Specialist",
  BackendApiSpecialist: "Aro · Backend/API Specialist",
  BrainstormingPartner: "Aro · Brainstorming Partner",
  BusinessKnowledgeExpert: "Aro · Business Knowledge Expert",
  CIDiagnosticsSpecialist: "Aro · CI Diagnostics Specialist",
  CloudDeploymentSpecialist: "Aro · Cloud Deployment Specialist",
  ComfyUICustomNodeSpecialist: "Aro · ComfyUI Custom Node Specialist",
  ContextAndSchemaAuditor: "Aro · Context and Schema Auditor",
  ContextSummarizer: "Aro · Context Summarizer",
  DatabaseAndORMSpecialist: "Aro · Database and ORM Specialist",
  DesignSystemSpecialist: "Aro · Design System Specialist",
  DevelopmentContainerSpecialist: "Aro · Development Container Specialist",
  DocumentationSpecialist: "Aro · Documentation Specialist",
  FrameworkDiagnosticsSpecialist: "Aro · Framework Diagnostics Specialist",
  GeneralCodingSpecialist: "Aro · General Coding Specialist",
  GitAndPullRequestSpecialist: "Aro · Git and Pull Request Specialist",
  GitHubIssuesAndProjectsSpecialist: "Aro · GitHub Issues and Projects Specialist",
  InfrastructureAsCodeSpecialist: "Aro · Infrastructure as Code Specialist",
  KubernetesSpecialist: "Aro · Kubernetes Specialist",
  LocalLLMInferenceSpecialist: "Aro · Local LLM Inference Specialist",
  MCPServerGenerator: "Aro · MCP Server Generator",
  UIMockupAndWireframeSpecialist: "Aro · UI Mockup and Wireframe Specialist",
  MonorepoManager: "Aro · Monorepo Manager",
  PolyglotBuildSpecialist: "Aro · Polyglot Build Specialist",
  NextJsSpecialist: "Aro · Next.js Specialist",
  ObservabilitySpecialist: "Aro · Observability Specialist",
  OfficeDocumentGenerator: "Aro · Office Document Generator",
  PerformanceProfiler: "Aro · Performance Profiler",
  ProductModernizationExpert: "Aro · Product Modernization Expert",
  ProjectAssessmentExpert: "Aro · Project Assessment Expert",
  SpecificationAndCodeReviewer: "Aro · Specification and Code Reviewer",
  ReactAndViteSpecialist: "Aro · React and Vite Specialist",
  SystemRebuildAssessmentLead: "Aro · System Rebuild Assessment Lead",
  ReleaseManager: "Aro · Release Manager",
  SecurityAndIdentitySpecialist: "Aro · Security and Identity Specialist",
  TestInfrastructureSpecialist: "Aro · Test Infrastructure Specialist",
  WebResearcher: "Aro · Web Researcher",
};

test("every contributed agent exists", () => {
  const agents = manifest.contributes?.chatAgents ?? [];
  assert.ok(agents.length > 0);
  assert.ok(!agents.some((agent) => /\/Aro(?:Judge)?\.agent\.md$/.test(agent.path)));

  for (const agent of agents) {
    assert.ok(fs.existsSync(path.resolve(agent.path)), `Missing ${agent.path}`);
    const id = path.basename(agent.path).replace(/\.agent\.md$/i, "");
    assert.doesNotMatch(id, /^(Code|Gov|Infra)[A-Z]/, `${id} retains a category prefix`);
    assert.equal(agent.when, `!aroMgmt.agentDisabled.${id}`);
  }
});

test("worker filenames and frontmatter match the canonical roles", () => {
  const agents = manifest.contributes?.chatAgents ?? [];
  assert.equal(agents.length, 40);
  assert.deepEqual(
    agents.map((agent) => path.basename(agent.path).replace(/\.agent\.md$/i, "")).sort(),
    Object.keys(expectedWorkerNames).sort(),
  );

  for (const agent of agents) {
    const id = path.basename(agent.path).replace(/\.agent\.md$/i, "");
    const source = fs.readFileSync(path.resolve(agent.path), "utf8");
    const name = source.match(/^name:\s*"(.+)"\s*$/m)?.[1];
    assert.equal(name, expectedWorkerNames[id], `Unexpected display name or filename for ${id}`);
  }
});

test("worker display names are unique and do not use category prefixes", () => {
  const agents = manifest.contributes?.chatAgents ?? [];
  const names = agents.map((agent) => {
    const source = fs.readFileSync(path.resolve(agent.path), "utf8");
    const name = source.match(/^name:\s*[\"']?(.+?)[\"']?\s*$/m)?.[1]?.trim();
    assert.ok(name, `Missing display name in ${agent.path}`);
    assert.doesNotMatch(name, /^(Code|Gov|Infra)[A-Z]/, `${name} retains a category prefix`);
    return name;
  });

  assert.equal(new Set(names).size, names.length, "Agent display names must be unique");
});

test("context auditor returns traceable records and does not infer empty sources from no matches", () => {
  const auditor = fs.readFileSync(
    "agents/ContextAndSchemaAuditor.agent.md",
    "utf8",
  );
  assert.match(auditor, /Return full evidence records, not only summaries or citations/);
  assert.match(auditor, /`evidence_id`, `source`, `container`, `native_id`, `revision`, `run_id`/);
  assert.match(auditor, /successful listing of the exact authorized scope/);
  assert.match(auditor, /A search with no matches.*does not establish emptiness/s);
});

test("agent extension declares its skill and Copilot dependencies", () => {
  assert.deepEqual(
    manifest.extensionDependencies,
    ["UtopikPrompt.aro-skills-for-copilot", "GitHub.copilot-chat"]
  );
});
