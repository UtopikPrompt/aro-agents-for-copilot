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
  DiagramSpecialist: "Aro · Diagram Specialist",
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
  assert.equal(agents.length, 41);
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

test("workers declare their tools and preserve intentional empty inventories", () => {
  const toolsByWorker = new Map();

  for (const agent of manifest.contributes.chatAgents) {
    const id = path.basename(agent.path).replace(/\.agent\.md$/i, "");
    const source = fs.readFileSync(path.resolve(agent.path), "utf8");
    const frontmatter = source.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1];
    assert.ok(frontmatter, `Missing frontmatter in ${agent.path}`);
    assert.ok(/^description:\s*(?:.|[\r\n]\s+)+$/m.test(frontmatter), `Missing description in ${agent.path}`);

    const toolsDeclaration = frontmatter.match(/^tools:\s*\[(.*?)\]\s*$/m)?.[1];
    assert.ok(toolsDeclaration !== undefined, `Missing tools declaration in ${agent.path}`);

    const tools = [...toolsDeclaration.matchAll(/['"]?([^'",\s]+)['"]?/g)]
      .map((match) => match[1])
      .filter(Boolean);
    toolsByWorker.set(id, new Set(tools));
  }

  for (const [id, tools] of toolsByWorker) {
    assert.ok(tools instanceof Set, `${id} must have a parsed tools inventory`);
  }

  assert.ok(toolsByWorker.get("GitAndPullRequestSpecialist")?.has("execute"), "GitAndPullRequestSpecialist must declare execute tool");
  assert.ok(toolsByWorker.get("GitAndPullRequestSpecialist")?.has("github/*"), "GitAndPullRequestSpecialist must declare github/* tool family");
  assert.ok(toolsByWorker.get("AzureDevOpsSpecialist")?.has("ado-remote-mcp/*"), "AzureDevOpsSpecialist must declare ado-remote-mcp/* tool family");
  assert.ok(toolsByWorker.get("WebResearcher")?.has("web"), "WebResearcher must declare web tool");
  assert.equal(toolsByWorker.get("ProjectAssessmentExpert")?.size, 0, "ProjectAssessmentExpert must be tool-free");
});

test("each canonical worker has independent efficient and complete delivery defaults", () => {
  const existingDefaults = {
    BrainstormingPartner: /Token-Saving Execution Routine.*Preserve requested detail, complete artifacts, required evidence, uncertainty, checks, and applicable instructions and gates.*terse schema payload unless the user requests another format/s,
    BusinessKnowledgeExpert: /Work efficiently and avoid repeated output.*retain requested detail, complete artifacts, required evidence, uncertainty, checks, and applicable gates.*Keep conclusions concise but artifact detail complete/s,
    ComfyUICustomNodeSpecialist: /Work efficiently and avoid repeated output.*retain requested detail, complete artifacts, required evidence, uncertainty, checks, and applicable gates.*Return a concise summary/s,
    ContextSummarizer: /Work efficiently and avoid repeated output.*retain requested detail, complete artifacts, required evidence, uncertainty, checks, and applicable gates.*Omit greetings, repeated file dumps/s,
    GeneralCodingSpecialist: /Work efficiently and avoid repeated output.*retain requested detail, complete artifacts, required evidence, uncertainty, checks, and applicable gates.*Return a concise finding or change summary/s,
    UIMockupAndWireframeSpecialist: /Work efficiently and avoid repeated output.*retain requested detail, complete artifacts, required evidence, uncertainty, checks, and applicable gates.*one concise design note/s,
    WebResearcher: /Work efficiently and avoid repeated output.*retain requested detail, complete artifacts, required evidence, uncertainty, checks, and applicable gates.*Return a concise answer/s,
  };
  for (const agent of manifest.contributes.chatAgents) {
    const id = path.basename(agent.path).replace(/\.agent\.md$/i, "");
    const source = fs.readFileSync(path.resolve(agent.path), "utf8").replace(/\s+/g, " ");
    const expected = existingDefaults[id] ?? /Inspect task-relevant material efficiently and avoid repeated output\. Keep responses concise without omitting requested detail, complete artifacts, required evidence, uncertainty, checks, or applicable instructions and gates\./;
    assert.match(source, expected, `Missing independent delivery default for ${id}`);
  }
});

test("general coding defaults to concise output without excluding requested whole files", () => {
  const source = fs.readFileSync("agents/GeneralCodingSpecialist.agent.md", "utf8").replace(/\s+/g, " ");
  assert.match(source, /Avoid returning whole files or chat history unless explicitly requested or necessary for a required artifact\./);
  assert.doesNotMatch(source, /Do not return whole files or chat history\./);
});

test("brainstorming avoids analogies by default but honors explicit requests", () => {
  const source = fs.readFileSync("agents/BrainstormingPartner.agent.md", "utf8").replace(/\s+/g, " ");
  assert.match(source, /Avoid conceptual analogies by default; include them when explicitly requested\./);
  assert.doesNotMatch(source, /Never write[^.]*conceptual analogies/);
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
  assert.match(auditor.replace(/\s+/g, " "), /Return each complete evidence record once and refer to its ID from the narrative and matrices rather than duplicating the record/);
  assert.match(auditor.replace(/\s+/g, " "), /Do not omit required record fields, source locators, material findings or uncertainty/);
});

test("agent extension declares its skill and Copilot dependencies", () => {
  assert.deepEqual(
    manifest.extensionDependencies,
    ["UtopikPrompt.aro-skills-for-copilot", "GitHub.copilot-chat"]
  );
});

test("Git specialist honors direct scoped authorization and preserves existing work", () => {
  const source = fs.readFileSync("agents/GitAndPullRequestSpecialist.agent.md", "utf8").replace(/\s+/g, " ");
  assert.match(source, /An explicit request authorizes the requested work and its necessary routine steps without repeated confirmation/);
  assert.match(source, /A proposal-only request does not authorize execution/);
  assert.match(source, /target or scope is materially ambiguous, authorization is missing, or a proposed action is outside scope/);
  assert.match(source, /Honor mandatory platform consent/);
  assert.match(source, /Permission to commit does not imply permission to push, open a PR, merge, or delete branches/);
  assert.match(source, /including staged and untracked changes/);
  assert.match(source, /require explicit user authorization naming the affected files and proposed restoration/);
  assert.match(source, /If the direct request already provides that authorization, do not ask again/);
  assert.match(source, /Check worktree usage and local changes first/);
  assert.match(source, /Choose a reasonable unused branch name when none is specified/);
  assert.match(source, /stop rather than overwrite existing work or use a branch checked out in another worktree/);
  assert.match(source, /Determine the requested change set from the user request, context, and actual diffs/);
  assert.match(source, /Preserve unrelated staged work and mixed unrelated hunks/);
  assert.match(source, /Rebase, amend, reset, cherry-pick, stash, and conflict recovery require the corresponding request/);
});
