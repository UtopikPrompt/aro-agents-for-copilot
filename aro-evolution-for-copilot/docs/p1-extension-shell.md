# P1 extension shell

The P1 package is an installable, read-only VS Code extension shell. It contributes exactly:

- `aro-evolution.showStatus`
- `aro-evolution.runHealthCheck`
- `aro-evolution.inspectProposals`

The shell starts with operational mode `inactive`. It has no Management integration, external calls,
state persistence, mutation, approval, apply, routing, activation, sandbox, training, Marketplace,
deployment, or publishing behavior.

## Proposal metadata governance

The supported schema is `1.0.0`. A valid envelope contains only `schemaVersion` and `proposals`.
There can be at most five proposals. Every proposal contains exactly `id`, `scope`, `lifecycle`,
and `model`, bound respectively to:

```json
{
  "scope": "read-only-inspection",
  "lifecycle": "proposal",
  "model": "metadata-only"
}
```

Malformed, oversized, unsupported, or future-schema input is logically quarantined and represented by
a degraded, inactive state with zero proposal values. Quarantine does not write, migrate, or repair
the source.

## Audit views

Audit documents use the `audit://aro-evolution/` scheme. They are immutable provider-backed views
and explicitly report `persisted: false`. They carry no writable document capability and create no
durable storage.

Operational P2+ modules are outside this package and are excluded from VSIX contents.
