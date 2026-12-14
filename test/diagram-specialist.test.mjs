import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const source = fs.readFileSync(
  "com.github.copilot/agents/DiagramSpecialist.agent.md",
  "utf8",
);

test("DiagramSpecialist declares executable tools and delivery contracts", () => {
  assert.match(source, /^name:\s*"Aro · Diagram Specialist"$/m);
  assert.match(source, /^tools:\s*\[ read, search, edit, execute, todo \]$/m);
  assert.match(source, /## Missing Tool Handoff/);
  assert.match(source, /## Existing Edit Protection/);
});

test("DiagramSpecialist keeps Mermaid native and renderers optional", () => {
  assert.match(source, /With no explicit format, produce Mermaid in Markdown/);
  assert.match(source, /Never install a package, binary, browser, extension, or runtime/);
  assert.match(source, /Never silently substitute Mermaid/);
  assert.match(source, /draw\.io remains blocked until a verified structured converter/);
});

test("DiagramSpecialist distinguishes semantic source from generated artifacts", () => {
  assert.match(source, /Keep semantic Mermaid, D2, or PlantUML source canonical/);
  assert.match(source, /Never hand-author SVG, PNG, HTML diagram geometry, or draw\.io XML/);
  assert.match(source, /syntax reviewed, rendering unverified/);
});
