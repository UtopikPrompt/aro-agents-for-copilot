import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";

export const SUPPORTED_RENDERERS = {
  mermaid: {
    executable: "mmdc",
    versionArgs: ["--version"],
    sourceExtension: ".mmd",
    outputFormats: ["svg", "png"],
    install: "Install @mermaid-js/mermaid-cli and its supported Chromium runtime.",
  },
  d2: {
    executable: "d2",
    versionArgs: ["--version"],
    sourceExtension: ".d2",
    outputFormats: ["svg", "png"],
    install: "Install the D2 CLI for the current operating system.",
  },
  plantuml: {
    executable: "plantuml",
    versionArgs: ["-version"],
    sourceExtension: ".puml",
    outputFormats: ["svg", "png"],
    install: "Install the PlantUML CLI and a supported Java runtime.",
  },
};

export async function runCommand(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    const launch = process.platform === "win32"
      ? {
          command: process.env.ComSpec || "cmd.exe",
          args: [
            "/d",
            "/s",
            "/c",
            [command, ...args].map(quoteWindowsArgument).join(" "),
          ],
        }
      : { command, args };
    const child = spawn(launch.command, launch.args, {
      cwd: options.cwd,
      env: options.env ?? process.env,
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
    });
    let stdout = "";
    let stderr = "";
    let settled = false;
    const timeoutMs = options.timeoutMs ?? 120_000;
    const timer = setTimeout(() => {
      child.kill();
      reject(new Error(`Command timed out after ${timeoutMs} ms: ${command}`));
    }, timeoutMs);

    const finish = (callback) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      callback();
    };

    child.stdout.on("data", (chunk) => {
      stdout += chunk;
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk;
    });
    child.on("error", (error) => {
      finish(() => reject(error));
    });
    child.on("close", (status, signal) => {
      finish(() => resolve({ status, signal, stdout, stderr }));
    });
  });
}

function quoteWindowsArgument(value) {
  return `"${String(value).replaceAll('"', '\\"')}"`;
}

export async function preflightRenderer(format, runner = runCommand) {
  const renderer = SUPPORTED_RENDERERS[format];
  if (!renderer) {
    throw new Error(`Unsupported source format: ${format}`);
  }

  try {
    const result = await runner(renderer.executable, renderer.versionArgs);
    if (result.status !== 0) {
      return unavailable(renderer, result.stderr || result.stdout);
    }
    return {
      available: true,
      executable: renderer.executable,
      version: (result.stdout || result.stderr).trim(),
    };
  } catch (error) {
    return unavailable(renderer, error.message);
  }
}

function unavailable(renderer, detail) {
  return {
    available: false,
    executable: renderer.executable,
    detail: detail.trim(),
    install: renderer.install,
  };
}

export function buildRenderCommand(format, sourcePath, outputPath) {
  const renderer = SUPPORTED_RENDERERS[format];
  if (!renderer) throw new Error(`Unsupported source format: ${format}`);

  const source = path.resolve(sourcePath);
  const output = path.resolve(outputPath);
  const outputFormat = path.extname(output).slice(1).toLowerCase();
  if (!renderer.outputFormats.includes(outputFormat)) {
    throw new Error(`Unsupported ${format} output format: ${outputFormat}`);
  }

  if (format === "mermaid") {
    return {
      command: renderer.executable,
      args: ["-i", source, "-o", output],
      expectedOutputPath: output,
    };
  }
  if (format === "d2") {
    return {
      command: renderer.executable,
      args: [source, output],
      expectedOutputPath: output,
    };
  }

  const sourceName = path.basename(source, path.extname(source));
  const expectedOutputPath = path.join(path.dirname(output), `${sourceName}.${outputFormat}`);
  if (path.normalize(expectedOutputPath) !== path.normalize(output)) {
    throw new Error(
      `PlantUML output must be named ${path.basename(expectedOutputPath)} beside the requested source`,
    );
  }
  return {
    command: renderer.executable,
    args: [`-t${outputFormat}`, "-o", path.dirname(output), source],
    expectedOutputPath,
  };
}

export async function renderDiagram({
  format,
  sourcePath,
  outputPath,
  runner = runCommand,
  preflight = true,
}) {
  const source = path.resolve(sourcePath);
  if (!fs.existsSync(source) || !fs.statSync(source).isFile()) {
    throw new Error(`Diagram source does not exist: ${source}`);
  }

  if (preflight) {
    const availability = await preflightRenderer(format, runner);
    if (!availability.available) {
      const error = new Error(
        `${availability.executable} is unavailable. ${availability.install}`,
      );
      error.code = "RENDERER_UNAVAILABLE";
      error.detail = availability.detail;
      throw error;
    }
  }

  const command = buildRenderCommand(format, source, outputPath);
  fs.mkdirSync(path.dirname(command.expectedOutputPath), { recursive: true });
  const result = await runner(command.command, command.args);
  if (result.status !== 0) {
    throw new Error(
      `Rendering failed (${command.command} exited ${result.status}): ${(
        result.stderr || result.stdout
      ).trim()}`,
    );
  }

  if (
    !fs.existsSync(command.expectedOutputPath) ||
    fs.statSync(command.expectedOutputPath).size === 0
  ) {
    throw new Error(`Renderer did not create a non-empty output: ${command.expectedOutputPath}`);
  }
  validateRenderedArtifact(command.expectedOutputPath);

  return {
    command: [command.command, ...command.args],
    outputPath: command.expectedOutputPath,
    size: fs.statSync(command.expectedOutputPath).size,
  };
}

export function validateRenderedArtifact(filePath) {
  const resolved = path.resolve(filePath);
  if (!fs.existsSync(resolved) || fs.statSync(resolved).size === 0) {
    throw new Error(`Rendered artifact is missing or empty: ${resolved}`);
  }

  const extension = path.extname(resolved).toLowerCase();
  if (extension === ".svg") {
    const content = fs.readFileSync(resolved, "utf8");
    if (!/<svg[\s>]/i.test(content) || !/<\/svg>/i.test(content)) {
      throw new Error(`Rendered SVG is not structurally valid: ${resolved}`);
    }
  } else if (extension === ".png") {
    const content = fs.readFileSync(resolved);
    const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
    if (content.length < 24 || !content.subarray(0, 8).equals(signature)) {
      throw new Error(`Rendered PNG signature is invalid: ${resolved}`);
    }
    const width = content.readUInt32BE(16);
    const height = content.readUInt32BE(20);
    if (width === 0 || height === 0) {
      throw new Error(`Rendered PNG dimensions are invalid: ${resolved}`);
    }
    return { format: "png", width, height };
  } else {
    throw new Error(`Unsupported rendered artifact validation: ${extension}`);
  }
  return { format: extension.slice(1) };
}

export function createHtmlFromSvg(svgPath, htmlPath, title = "Technical diagram") {
  const svg = path.resolve(svgPath);
  if (!fs.existsSync(svg) || fs.statSync(svg).size === 0) {
    throw new Error(`SVG does not exist or is empty: ${svg}`);
  }

  const html = path.resolve(htmlPath);
  fs.mkdirSync(path.dirname(html), { recursive: true });
  const relativeSvg = path.relative(path.dirname(html), svg).replaceAll("\\", "/");
  const safeTitle = escapeHtmlAttribute(title);
  fs.writeFileSync(
    html,
    `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${safeTitle}</title>
</head>
<body>
  <main>
    <img src="${relativeSvg}" alt="${safeTitle}">
  </main>
</body>
</html>
`,
  );
  return html;
}

function escapeHtmlAttribute(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

export const DRAWIO_STATUS = {
  supported: false,
  reason: "A verified converter is required before draw.io export can be enabled.",
};
