"use strict";

const SCHEMA_VERSION = "1.0.0";
const MAX_PROPOSALS = 5;
const PROPOSAL_BINDING = Object.freeze({
  scope: "read-only-inspection",
  lifecycle: "proposal",
  model: "metadata-only",
});
const ENVELOPE_KEYS = Object.freeze(["schemaVersion", "proposals"]);
const PROPOSAL_KEYS = Object.freeze(["id", "scope", "lifecycle", "model"]);

function deepFreeze(value) {
  if (!value || typeof value !== "object" || Object.isFrozen(value)) return value;
  Object.freeze(value);
  for (const child of Object.values(value)) deepFreeze(child);
  return value;
}

function hasExactKeys(value, expected) {
  return value
    && typeof value === "object"
    && !Array.isArray(value)
    && Object.keys(value).length === expected.length
    && expected.every((key) => Object.prototype.hasOwnProperty.call(value, key));
}

function isValidProposal(value) {
  return hasExactKeys(value, PROPOSAL_KEYS)
    && typeof value.id === "string"
    && value.id.length > 0
    && value.id.length <= 128
    && value.scope === PROPOSAL_BINDING.scope
    && value.lifecycle === PROPOSAL_BINDING.lifecycle
    && value.model === PROPOSAL_BINDING.model;
}

function degradedState(reason) {
  return deepFreeze({
    schemaVersion: SCHEMA_VERSION,
    operationalMode: "inactive",
    health: "degraded",
    quarantine: {
      active: true,
      reason,
      mutation: "forbidden",
      migration: "forbidden",
      repair: "forbidden",
    },
    proposals: [],
  });
}

function createShellState(metadata) {
  if (metadata === undefined) {
    return deepFreeze({
      schemaVersion: SCHEMA_VERSION,
      operationalMode: "inactive",
      health: "healthy",
      quarantine: {
        active: false,
        reason: null,
      },
      proposals: [],
    });
  }

  if (!hasExactKeys(metadata, ENVELOPE_KEYS)) {
    return degradedState("malformed-schema");
  }
  if (metadata.schemaVersion !== SCHEMA_VERSION) {
    return degradedState("future-or-unsupported-schema");
  }
  if (!Array.isArray(metadata.proposals) || metadata.proposals.length > MAX_PROPOSALS) {
    return degradedState("malformed-proposals");
  }
  if (!metadata.proposals.every(isValidProposal)) {
    return degradedState("invalid-proposal-binding");
  }

  const proposals = metadata.proposals.map(({ id, scope, lifecycle, model }) => ({
    id,
    scope,
    lifecycle,
    model,
  }));

  return deepFreeze({
    schemaVersion: SCHEMA_VERSION,
    operationalMode: "inactive",
    health: "healthy",
    quarantine: {
      active: false,
      reason: null,
    },
    proposals,
  });
}

module.exports = {
  MAX_PROPOSALS,
  PROPOSAL_BINDING,
  SCHEMA_VERSION,
  createShellState,
  deepFreeze,
};
