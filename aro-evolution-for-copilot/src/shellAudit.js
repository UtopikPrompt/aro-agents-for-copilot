"use strict";

const AUDIT_SCHEME = "audit";
const AUDIT_AUTHORITY = "aro-evolution";

function isAuditUri(uri) {
  return Boolean(uri)
    && uri.scheme === AUDIT_SCHEME
    && uri.authority === AUDIT_AUTHORITY;
}

function auditUri(Uri, view) {
  return Uri.parse(`${AUDIT_SCHEME}://${AUDIT_AUTHORITY}/${view}`);
}

function renderAudit(view, state) {
  if (view === "status" || view === "health") {
    return JSON.stringify({
      view,
      immutable: true,
      persisted: false,
      operationalMode: state.operationalMode,
      health: state.health,
      quarantine: state.quarantine,
      proposalCount: state.proposals.length,
    }, null, 2);
  }

  if (view === "proposals") {
    return JSON.stringify({
      view,
      immutable: true,
      persisted: false,
      schemaVersion: state.schemaVersion,
      maxProposals: 5,
      proposals: state.proposals,
    }, null, 2);
  }

  throw new Error(`Unknown audit view: ${view}`);
}

module.exports = {
  AUDIT_AUTHORITY,
  AUDIT_SCHEME,
  auditUri,
  isAuditUri,
  renderAudit,
};
