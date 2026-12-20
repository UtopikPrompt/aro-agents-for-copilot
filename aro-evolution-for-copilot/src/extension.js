"use strict";

const { auditUri, isAuditUri, renderAudit } = require("./shellAudit");
const { createShellState } = require("./shellState");

const COMMANDS = Object.freeze({
  showStatus: "aro-evolution.showStatus",
  runHealthCheck: "aro-evolution.runHealthCheck",
  inspectProposals: "aro-evolution.inspectProposals",
});

function activate(context, vscodeApi) {
  const vscode = vscodeApi || require("vscode");
  const state = createShellState();

  const auditProvider = {
    provideTextDocumentContent(uri) {
      if (!isAuditUri(uri)) throw new Error("Aro audit provider accepts audit:// URIs only");
      const view = uri.path.replace(/^\//, "");
      return renderAudit(view, state);
    },
  };

  context.subscriptions.push(
    vscode.workspace.registerTextDocumentContentProvider("audit", auditProvider),
    vscode.commands.registerCommand(COMMANDS.showStatus, async () => {
      const document = await vscode.workspace.openTextDocument(auditUri(vscode.Uri, "status"));
      await vscode.window.showTextDocument(document, { preview: true });
      return state;
    }),
    vscode.commands.registerCommand(COMMANDS.runHealthCheck, async () => {
      const document = await vscode.workspace.openTextDocument(auditUri(vscode.Uri, "health"));
      await vscode.window.showTextDocument(document, { preview: true });
      return {
        operationalMode: state.operationalMode,
        health: state.health,
        quarantine: state.quarantine,
      };
    }),
    vscode.commands.registerCommand(COMMANDS.inspectProposals, async () => {
      const document = await vscode.workspace.openTextDocument(auditUri(vscode.Uri, "proposals"));
      await vscode.window.showTextDocument(document, { preview: true });
      return state.proposals;
    }),
  );
}

function deactivate() {}

module.exports = {
  COMMANDS,
  activate,
  deactivate,
};
