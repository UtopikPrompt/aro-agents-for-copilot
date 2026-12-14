import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  DRAWIO_STATUS,
  SUPPORTED_RENDERERS,
  buildRenderCommand,
  createHtmlFromSvg,
  preflightRenderer,
  renderDiagram,
  validateRenderedArtifact,
} from "../scripts/diagram-renderer.mjs";

function tempDirectory(context) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "aro-diagram-"));
  context.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  return directory;
}

test("declares only executable-backed source renderers", () => {
  assert.deepEqual(Object.keys(SUPPORTED_RENDERERS), ["mermaid", "d2", "plantuml"]);
  assert.equal(SUPPORTED_RENDERERS.mermaid.executable, "mmdc");
  assert.equal(DRAWIO_STATUS.supported, false);
});

test("preflight reports a missing renderer without installing", async () => {
  const result = await preflightRenderer("d2", async () => {
    throw new Error("ENOENT");
  });

  assert.equal(result.available, false);
  assert.equal(result.executable, "d2");
  assert.match(result.install, /D2 CLI/);
  assert.equal(result.detail, "ENOENT");
});

test("buildRenderCommand uses the correct Mermaid arguments", () => {
  const command = buildRenderCommand(
    "mermaid",
    "diagrams/system.mmd",
    "diagrams/system.svg",
  );

  assert.equal(command.command, "mmdc");
  assert.deepEqual(command.args.slice(0, 1), ["-i"]);
  assert.match(command.args[command.args.length - 1], /system\.svg$/);
});

test("renderDiagram runs the renderer and rejects an absent output", async (context) => {
  const directory = tempDirectory(context);
  const source = path.join(directory, "system.mmd");
  fs.writeFileSync(source, "flowchart TD\n  A --> B\n");

  await assert.rejects(
    renderDiagram({
      format: "mermaid",
      sourcePath: source,
      outputPath: path.join(directory, "system.svg"),
      preflight: false,
      runner: async () => ({ status: 0, stdout: "", stderr: "" }),
    }),
    /did not create a non-empty output/,
  );
});

test("renderDiagram accepts only a renderer-created output", async (context) => {
  const directory = tempDirectory(context);
  const source = path.join(directory, "system.mmd");
  const output = path.join(directory, "system.svg");
  fs.writeFileSync(source, "flowchart TD\n  A --> B\n");

  const result = await renderDiagram({
    format: "mermaid",
    sourcePath: source,
    outputPath: output,
    preflight: false,
    runner: async () => {
      fs.writeFileSync(output, '<svg xmlns="http://www.w3.org/2000/svg"><text>A</text></svg>');
      return { status: 0, stdout: "rendered", stderr: "" };
    },
  });

  assert.equal(result.outputPath, output);
  assert.ok(result.size > 0);
});

test("validateRenderedArtifact reads PNG dimensions", (context) => {
  const directory = tempDirectory(context);
  const png = path.join(directory, "system.png");
  const content = Buffer.alloc(24);
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]).copy(content);
  content.writeUInt32BE(1200, 16);
  content.writeUInt32BE(800, 20);
  fs.writeFileSync(png, content);

  assert.deepEqual(validateRenderedArtifact(png), {
    format: "png",
    width: 1200,
    height: 800,
  });
});

test("createHtmlFromSvg references a local SVG without scripts", (context) => {
  const directory = tempDirectory(context);
  const svg = path.join(directory, "system.svg");
  const html = path.join(directory, "system.html");
  fs.writeFileSync(svg, '<svg xmlns="http://www.w3.org/2000/svg"></svg>');

  createHtmlFromSvg(svg, html, 'System "overview"');
  const content = fs.readFileSync(html, "utf8");

  assert.match(content, /<img src="system\.svg"/);
  assert.doesNotMatch(content, /<script/i);
  assert.doesNotMatch(content, /https?:\/\//);
  assert.match(content, /System &quot;overview&quot;/);
});
