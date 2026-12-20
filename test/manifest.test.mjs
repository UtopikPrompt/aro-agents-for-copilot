import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import { syncReleaseVersion } from "../scripts/sync-release-version.mjs";
import path from "node:path";

const manifest = JSON.parse(fs.readFileSync("plugin.json", "utf8"));
const packageManifest = JSON.parse(fs.readFileSync("package.json", "utf8"));
const packageLock = JSON.parse(fs.readFileSync("package-lock.json", "utf8"));
const readme = fs.readFileSync("README.md", "utf8");
const aroCatalog = JSON.parse(fs.readFileSync("aro.catalog.json", "utf8"));
const agentDirectory = "com.github.copilot/agents";
const agentPaths = fs.readdirSync(agentDirectory)
  .filter((entry) => entry.endsWith(".agent.md"))
  .filter((entry) => !/^Aro(?:Judge)?\.agent\.md$/i.test(entry))
  .map((entry) => path.join(agentDirectory, entry));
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
  Generalist: "Aro · Generalist",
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

test("every plugin agent exists", () => {
  assert.ok(agentPaths.length > 0);
  assert.ok(!agentPaths.some((agentPath) => /\/Aro(?:Judge)?\.agent\.md$/.test(agentPath)));

  for (const agentPath of agentPaths) {
    assert.ok(fs.existsSync(path.resolve(agentPath)), `Missing ${agentPath}`);
    const id = path.basename(agentPath).replace(/\.agent\.md$/i, "");
    assert.doesNotMatch(id, /^(Code|Gov|Infra)[A-Z]/, `${id} retains a category prefix`);
  }
});

test("worker filenames and frontmatter match the canonical roles", () => {
  assert.equal(agentPaths.length, 42);
  assert.deepEqual(
    agentPaths.map((agentPath) => path.basename(agentPath).replace(/\.agent\.md$/i, "")).sort(),
    Object.keys(expectedWorkerNames).sort(),
  );

  for (const agentPath of agentPaths) {
    const id = path.basename(agentPath).replace(/\.agent\.md$/i, "");
    const source = fs.readFileSync(path.resolve(agentPath), "utf8");
    const name = source.match(/^name:\s*"(.+)"\s*$/m)?.[1];
    assert.equal(name, expectedWorkerNames[id], `Unexpected display name or filename for ${id}`);
  }
});

test("worker display names are unique and do not use category prefixes", () => {
  const names = agentPaths.map((agentPath) => {
    const source = fs.readFileSync(path.resolve(agentPath), "utf8");
    const name = source.match(/^name:\s*[\"']?(.+?)[\"']?\s*$/m)?.[1]?.trim();
    assert.ok(name, `Missing display name in ${agentPath}`);
    assert.doesNotMatch(name, /^(Code|Gov|Infra)[A-Z]/, `${name} retains a category prefix`);
    return name;
  });

  assert.equal(new Set(names).size, names.length, "Agent display names must be unique");
});

test("workers declare their tools and preserve intentional empty inventories", () => {
  const toolsByWorker = new Map();

  for (const agentPath of agentPaths) {
    const id = path.basename(agentPath).replace(/\.agent\.md$/i, "");
    const source = fs.readFileSync(path.resolve(agentPath), "utf8");
    const frontmatter = source.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1];
    assert.ok(frontmatter, `Missing frontmatter in ${agentPath}`);
    assert.ok(/^description:\s*(?:.|[\r\n]\s+)+$/m.test(frontmatter), `Missing description in ${agentPath}`);

    const toolsDeclaration = frontmatter.match(/^tools:\s*\[(.*?)\]\s*$/m)?.[1];
    assert.ok(toolsDeclaration !== undefined, `Missing tools declaration in ${agentPath}`);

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
  assert.ok(toolsByWorker.get("AzureDevOpsSpecialist")?.has("ado-remote-mcp/*"), "AzureDevOpsSpecialist must declare the Azure DevOps MCP tool family");
  assert.ok(toolsByWorker.get("WebResearcher")?.has("web"), "WebResearcher must declare web tool");
  assert.deepEqual([...toolsByWorker.get("Generalist") ?? []], ["*"], "Generalist must request all harness tools");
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
  for (const agentPath of agentPaths) {
    const id = path.basename(agentPath).replace(/\.agent\.md$/i, "");
    const source = fs.readFileSync(path.resolve(agentPath), "utf8").replace(/\s+/g, " ");
    const expected = existingDefaults[id] ?? /Inspect task-relevant material efficiently and avoid repeated output\. Keep responses concise without omitting requested detail, complete artifacts, required evidence, uncertainty, checks, or applicable instructions and gates\./;
    assert.match(source, expected, `Missing independent delivery default for ${id}`);
  }
});

test("every worker follows the efficient file-reading contract", () => {
  for (const agentPath of agentPaths) {
    const source = fs.readFileSync(path.resolve(agentPath), "utf8");
    assert.match(
      source,
      /Read a small task-relevant file completely in one pass when it fits cleanly in a normal read without truncation/,
      `Missing small-file reading guidance in ${agentPath}`,
    );
    assert.match(
      source,
      /For large files, locate relevant regions with search, then read broad, coherent ranges with enough surrounding context/,
      `Missing large-file reading guidance in ${agentPath}`,
    );
    assert.match(
      source,
      /Batch independent reads when possible/,
      `Missing efficient batching guidance in ${agentPath}`,
    );
    assert.match(
      source,
      /Avoid serial tiny reads and repeated rereading of the same fragment/,
      `Missing rereading guidance in ${agentPath}`,
    );
    assert.match(
      source,
      /use only positive 1-based line bounds/,
      `Missing positive line-bound guidance in ${agentPath}`,
    );
    assert.match(
      source,
      /If either bound is unknown, omit the range and request the whole file\/default read/,
      `Missing whole-file fallback guidance in ${agentPath}`,
    );
    assert.match(
      source,
      /never use a negative line value or `-1` sentinel/,
      `Missing negative range prohibition in ${agentPath}`,
    );
  }
});

test("workers do not mutate memory during ordinary delegated work", () => {
  for (const agentPath of agentPaths) {
    const source = fs.readFileSync(path.resolve(agentPath), "utf8");
    assert.match(
      source,
      /Never call memory, preference, or voting tools unless the user explicitly requests memory maintenance/,
      `Missing explicit memory-maintenance gate in ${agentPath}`,
    );
    assert.match(
      source,
      /Read-only, review, and delegated work do not authorize memory mutations or votes/,
      `Missing read-only memory prohibition in ${agentPath}`,
    );
  }
});

test("every worker has an explicit in-place editing contract", () => {
  for (const agentPath of agentPaths) {
    const source = fs.readFileSync(path.resolve(agentPath), "utf8").replace(/\s+/g, " ");
    assert.match(
      source,
      /resolve the exact authorized original file path and apply the change directly to that file/,
      `Missing direct-original-path requirement in ${agentPath}`,
    );
    assert.match(
      source,
      /never (?:copy|duplicate).*edit the copy/i,
      `Missing explicit copy-edit prohibition in ${agentPath}`,
    );
  }
});

test("every worker safely reassesses unexpected worktree changes", () => {
  for (const agentPath of agentPaths) {
    const source = fs.readFileSync(path.resolve(agentPath), "utf8").replace(/\s+/g, " ");
    assert.match(source, /Treat unexpected file\/worktree changes/i, `Missing unexpected-change diagnosis in ${agentPath}`);
    assert.match(source, /manual user changes or parallel-session changes/i, `Missing benign-cause guidance in ${agentPath}`);
    assert.match(source, /never infer agent error/i, `Missing agent-error prohibition in ${agentPath}`);
    assert.match(source, /Re-inspect current status and diffs and reassess the intended scope/i, `Missing scope reassessment in ${agentPath}`);
    assert.match(source, /Preserve unrelated work; never overwrite, revert, reset, restore, clean, or otherwise discard unknown work/i, `Missing preservation contract in ${agentPath}`);
    assert.match(source, /Continue only where intended edits remain non-overlapping and unambiguous/i, `Missing safe-continuation boundary in ${agentPath}`);
    assert.match(source, /stop and report the affected files plus the smallest decision needed/i, `Missing conflict stop in ${agentPath}`);
  }
});

test("core workers enforce the prior-art invariant", () => {
  const coreAgents = [
    "AgentOptimizer",
    "ArchitectureExpert", 
    "ArchitectureRecordsSpecialist",
    "AzureDevOpsSpecialist",
    "BackendApiSpecialist",
    "BrainstormingPartner",
    "BusinessKnowledgeExpert",
    "CIDiagnosticsSpecialist",
    "CloudDeploymentSpecialist",
    "ComfyUICustomNodeSpecialist",
    "ContextAndSchemaAuditor",
    "ContextSummarizer",
    "DatabaseAndORMSpecialist",
    "Generalist"
  ];
  
  for (const agentName of coreAgents) {
    const agentPath = path.join(agentDirectory, `${agentName}.agent.md`);
    if (fs.existsSync(agentPath)) {
      const source = fs.readFileSync(agentPath, "utf8");
      assert.match(
        source,
        /Before implementing any non-trivial change, Aro and every dispatched worker must check whether a similar capability or pattern already exists in the project/,
        `Missing prior-art invariant in ${agentName}`,
      );
      assert.match(
        source,
        /follow the repository-native implementation where appropriate/,
        `Missing repository-native guidance in ${agentName}`,
      );
      assert.match(
        source,
        /Aro and every dispatched worker must include prior-art checks in their workflow/,
        `Missing Aro/dispatched worker enforcement in ${agentName}`,
      );
    }
  }
});

test("general coding defaults to concise output without excluding requested whole files", () => {
  const source = fs.readFileSync(`${agentDirectory}/GeneralCodingSpecialist.agent.md`, "utf8").replace(/\s+/g, " ");
  assert.match(source, /Avoid returning whole files or chat history unless explicitly requested or necessary for a required artifact\./);
  assert.doesNotMatch(source, /Do not return whole files or chat history\./);
});

test("brainstorming avoids analogies by default but honors explicit requests", () => {
  const source = fs.readFileSync(`${agentDirectory}/BrainstormingPartner.agent.md`, "utf8").replace(/\s+/g, " ");
  assert.match(source, /Avoid conceptual analogies by default; include them when explicitly requested\./);
  assert.doesNotMatch(source, /Never write[^.]*conceptual analogies/);
});

test("agent-request issue template uses the agent-request label", () => {
  const templatePath = path.join(process.cwd(), ".github", "ISSUE_TEMPLATE", "agent-request.yml");
  assert.ok(fs.existsSync(templatePath));
  const template = fs.readFileSync(templatePath, "utf8");
  assert.match(template, /name:\s*Agent Request/);
  assert.match(template, /labels:\s*\r?\n\s+- agent-request/);
});

test("context auditor returns traceable records and does not infer empty sources from no matches", () => {
  const auditor = fs.readFileSync(
    `${agentDirectory}/ContextAndSchemaAuditor.agent.md`,
    "utf8",
  );
  assert.match(auditor, /Return full evidence records, not only summaries or citations/);
  assert.match(auditor, /`evidence_id`, `source`, `container`, `native_id`, `revision`, `run_id`/);
  assert.match(auditor, /successful listing of the exact authorized scope/);
  assert.match(auditor, /A search with no matches.*does not establish emptiness/s);
  assert.match(auditor.replace(/\s+/g, " "), /Return each complete evidence record once and refer to its ID from the narrative and matrices rather than duplicating the record/);
  assert.match(auditor.replace(/\s+/g, " "), /Do not omit required record fields, source locators, material findings or uncertainty/);
});

test("plugin manifest uses Agent Plugins 1.0 metadata", () => {
  assert.equal(
    manifest.$schema,
    "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json",
  );
  assert.equal(manifest.name, "aro-agents");
  assert.equal(manifest.description, "Specialist worker agents for GitHub Copilot.");
  assert.equal(packageManifest.version, manifest.version);
  assert.equal(
    manifest.extensions?.["com.github.copilot"]?.icon,
    "./com.github.copilot/icon.png",
  );
  assert.ok(fs.statSync("com.github.copilot/icon.png").isFile());
});

test("governed catalog compatibility is lazy and bounded", () => {
  assert.equal(aroCatalog.resourceType, "specialist");
  assert.equal(aroCatalog.topK, 5);
  assert.equal(aroCatalog.lazyLoad, true);
  assert.equal(aroCatalog.activation, "discovery-only");
  assert.equal(aroCatalog.contractLifecycle.state, "compatible");
  assert.deepEqual(aroCatalog.contractLifecycle.states, [
    "announced", "compatible", "restricted", "retired", "withdrawn",
  ]);
  assert.equal(aroCatalog.contractLifecycle.compatibility, "preserved");
  assert.equal(aroCatalog.migration.automaticActivation, "removed");
  assert.equal(aroCatalog.migration.directMutation, "removed");
  assert.equal(aroCatalog.migration.proposalApplication, "requires-explicit-human-and-release-gates");
  assert.equal(aroCatalog.migration.compatibilityWindow, "current-supported-contract");
  assert.equal(aroCatalog.migration.newActivation, "restricted");
  assert.equal(aroCatalog.migration.retirementStatus, "pending");
  assert.equal(aroCatalog.migration.retirementApproval, "required");
  assert.equal(aroCatalog.migration.withdrawal, "old-artifacts-withdrawn-only-after-retirement-approval");
  assert.equal(aroCatalog.migration.monitoring, "required");
  assert.equal(aroCatalog.resources.length, agentPaths.length);
  for (const resource of aroCatalog.resources) {
    assert.equal(resource.version, manifest.version);
    assert.equal(resource.compatibility, "github-copilot-plugin-1.0");
    assert.match(resource.definitionUri, /^\.\/com\.github\.copilot\/agents\/.+\.agent\.md$/);
  }
  const scale = Array.from({ length: 3000 }, (_, index) => ({
    id: `Agent-${index}`,
    description: index === 2999 ? "security authorization" : "worker",
  }));
  const discovered = scale.filter((resource) => resource.description.includes("security")).slice(0, aroCatalog.topK);
  assert.equal(discovered.length, 1);
});

test("plugin, package, and lock versions are consistent", () => {
  assert.equal(packageManifest.version, manifest.version);
  assert.equal(packageLock.version, manifest.version);
  assert.equal(packageLock.packages[""].version, manifest.version);
});

test("release workflow synchronizes versions from the release tag", () => {
  const packageScripts = JSON.parse(fs.readFileSync("package.json", "utf8")).scripts;
  assert.equal(packageScripts["sync-release"], "node scripts/sync-release-version.mjs");
  assert.ok(fs.readFileSync(".github/workflows/release.yml", "utf8").includes("npm run sync-release"));
});

test("release tag synchronizes all package versions in a checkout", () => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "aro-agents-release-"));
  try {
    fs.writeFileSync(path.join(cwd, "plugin.json"), JSON.stringify({ version: "0.0.0" }));
    fs.writeFileSync(path.join(cwd, "package.json"), JSON.stringify({ version: "0.0.0" }));
    fs.writeFileSync(
      path.join(cwd, "package-lock.json"),
      JSON.stringify({ version: "0.0.0", packages: { "": { version: "0.0.0" } } }),
    );

    assert.equal(syncReleaseVersion("v0.0.9", cwd), "0.0.9");
    assert.equal(JSON.parse(fs.readFileSync(path.join(cwd, "plugin.json"), "utf8")).version, "0.0.9");
    assert.equal(JSON.parse(fs.readFileSync(path.join(cwd, "package.json"), "utf8")).version, "0.0.9");
    const lock = JSON.parse(fs.readFileSync(path.join(cwd, "package-lock.json"), "utf8"));
    assert.equal(lock.version, "0.0.9");
    assert.equal(lock.packages[""].version, "0.0.9");
  } finally {
    fs.rmSync(cwd, { recursive: true, force: true });
  }
});

test("tooling does not restore VS Code extension or Marketplace publication", () => {
  assert.equal(packageManifest.private, true);
  assert.equal("publisher" in packageManifest, false);
  assert.equal("engines" in packageManifest, false);
  assert.equal("contributes" in packageManifest, false);
  assert.equal("devDependencies" in packageManifest, false);
  assert.equal(fs.existsSync(".github/workflows/publish.yml"), false);
});

test("README documents direct source installation and distinguishes Releases", () => {
  assert.match(readme, /Chat: Install Plugin from Source/);
  assert.match(readme, /\/plugin install UtopikPrompt\/aro-agents-for-copilot/);
  assert.match(readme, /copilot plugin install UtopikPrompt\/aro-agents-for-copilot/);
  assert.match(readme, /chat\.pluginLocations/);
  assert.match(readme, /The repository itself is the installable distribution/);
  assert.match(readme, /does not publish to a marketplace/);
});

test("Git specialist honors direct scoped authorization and preserves existing work", () => {
  const source = fs.readFileSync(`${agentDirectory}/GitAndPullRequestSpecialist.agent.md`, "utf8").replace(/\s+/g, " ");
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
