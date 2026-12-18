# Design

## Context

The [proposal](proposal.md) prepares step 04. Before Change 03, the API and migrator shared DATABASE_URL and the database test assumed one migration. Revision `42c4df4` separates credentials and implements the approved audit behavior. The approved structural revision builds on that baseline. Follow [ADR 0001](../../../../docs/decisions/0001-application.md), [ADR 0005](../../../../docs/decisions/0005-security.md) and [ADR 0006](../../../../docs/decisions/0006-concurrency.md).

## Goals / Non-Goals

Provide one internal transaction boundary usable by API and CLI callers. Prove it with synthetic operations against isolated PostgreSQL. Future producers own action definitions, authorization, retries and business validation. Keep health probes independent. Leave audit reads for administrators to step 22 and defer automated disposal under the [retention policy](../../../../docs/exploration/security.md).

## Decisions

### Transactions and outcomes (03.1, 03.8, 03.9)

Use one checked-out connection for business writes and SUCCESS inserts. Require at least one event for a successful audited command. Validate the full operation before commit. Propagate write errors to roll back all changes. A separate queue would add delivery state and allow gaps between business commit and audit visibility.

On a known rollback or refusal, release the connection before a single bounded independent attempt to record DENIED or FAILURE. This avoids waiting on a connection held by the same caller. Preserve the original result even on timeout. Emit one fixed diagnostic and increment a process-local counter without payload labels. Avoid recursive logging. Proposed optional reason codes come from a closed action policy. Never serialize database errors. A lost commit acknowledgement is indeterminate. Avoid asserting rollback or appending a contradictory FAILURE without checking committed events by operation ID.

### Storage and access (03.2, 03.6, 03.7)

Use a rooms.audit_events table with UUID primary key, server timestamptz, indexed operation UUID, actor kind, nullable user ID and historical role, action, object type and optional ID, outcome, optional reason code, explanation, internal comment and optional JSONB before and after values. Enforce actor combinations and outcomes with constraints. Keep actor snapshots independent of future account changes. Generate a fresh operation UUID at the trusted command boundary and pass it explicitly. Timestamp matching is ambiguous under concurrency. A parent graph adds no value for grouping.

Separate the migration owner from a non-owner runtime login with schema usage and table SELECT and INSERT only. Deny privilege escalation through ownership, inherited privileges, role switching or public grants. No mutation methods or routes. Application checks alone leave accidental SQL writes possible. Hash chains would address a different threat. Database owners and fabricated inserts by a compromised writer remain outside this guarantee.

### Field policies (03.3–03.5)

Build events from typed, action-specific Zod projections with trusted metadata. Reject unknown actions and invalid shapes. Drop unlisted keys at every level. Compare projected values, preserving explicit nulls for cleared fields. Omit empty snapshots. Full snapshots would retain unrelated data. Keep [D4](../../../../docs/exploration/mvp-audit.md) explanation and internal comment in distinct fields.

Check allowed text before side effects, including embedded activation and reset URLs, bearer credentials and password assignments with case and whitespace variants. Reject unsafe user text and record only safe refusal metadata. As a proposed default, replace unsafe generated text with [REDACTED]. Reject malformed identifiers instead of masking them. A denylist alone cannot protect newly introduced fields.

### Backend module refactor

Approved under [ADR 0008](../../../../docs/decisions/0008-backend-module-architecture.md). Keep the existing [audit scenarios](specs/audit-trail/spec.md), [health contracts](../../../specs/service-health/spec.md) and [workspace behavior](../../../specs/application-workspace/spec.md) intact. The original task groups and [verification report](../../../../docs/verification/establish-audit-trail.md) describe the baseline.

| Current source | Target location under apps/api/src | Ownership |
|---|---|---|
| main.ts and application assembly in health.ts | main.ts, app.module.ts | Start HTTP separately from NestJS composition. Support an injected test pool and close owned resources once. |
| config.ts and pool setup | infrastructure/config/database.config.ts, infrastructure/database/database.module.ts and database.provider.ts | Validate credentials and provide one restricted pool per application context. |
| migrate.ts | infrastructure/database/migrate.ts | Keep explicit owner-only migration execution. Update the package command, compiled test entry and relative path to apps/api/drizzle. |
| HealthController and probe | modules/health/{index,health.module,health.controller,health.service}.ts | Keep HTTP response mapping in the controller and the bounded probe in the service. |
| audit.ts | modules/audit/{index,audit.module,audit.writer,audit.repository}.ts | Keep transaction ownership, outcome classification and timeout handling in the writer. Pass the checked-out client into the repository for each insert. |
| audit-event.ts | modules/audit/{audit.types,audit.errors,audit.event,audit.redaction}.ts | Separate types, error classes, projection and text checks. Preserve one runtime identity for Denied and SensitiveInput. |

Export HealthModule from health. Expose AuditModule, AuditWriter, caller-facing errors, the loss counter accessor and required public types from audit. Keep the repository private. Inject trusted policies through module registration so tests can supply synthetic policies without registering fake production actions. Verify the writer in a Nest application context without an HTTP listener. Keep the independent failure write after release of the main client.

Use aliases such as `@modules/audit` and `@infrastructure/database` in API source. Map them to explicit entry points in TypeScript, tsx and Vitest. For compiled Node execution, propose a build-time alias rewrite of emitted JavaScript and declarations. Review any added build dependency during implementation. TypeScript paths alone leave unresolved imports in compiled files. Keep the existing Node16 module setting and `@rooms/*` contracts.

Make ESLint check the importing file and resolved target. Permit local relative imports, public cross-feature aliases and workspace packages. Fail lint on deep alias imports, relative traversal to another feature, private re-exports and imports through a feature's own public entry from its internals. Include type-only imports. Exercise both passing and failing examples without committing broken source.

Move unit tests to colocated TypeScript specs. Run them against source. Separate PostgreSQL integration and browser smoke coverage while retaining a compiled-artifact test for startup and migrations. Give test type checking its own configuration and exclude specs and test helpers from production output. Verify from a clean build so stale flat files cannot hide broken imports.

## Risks / Trade-offs

- Arbitrary secrets in prose may evade detection → constrain inputs and test synthetic positive and negative examples. Extend patterns alongside future link formats.
- Audit outages block successful changes and can lose failed attempts → exercise both paths and count losses locally. Counter state resets on restart.
- Shared local credentials defeat database restrictions → isolate migration configuration from the running service and verify effective grants with a real runtime connection.

## Migration Plan

For the structural revision, migrate one feature at a time after configuring build and test resolution. Update affected commands, tests and links together. Re-run the complete suite and refresh evidence for all 17 scenarios before publication. If the refactor fails, restore the application layout and tooling from the verified baseline while retaining both migrations and all database contents.

### Original audit rollout

1. Preserve the baseline migration. Document separate ignored runtime and migration settings for fresh and existing volumes. Provision the restricted login explicitly with synthetic credentials before grants. Use a migration-only connection setting with no fallback to runtime credentials.
2. Apply the additive migration through the explicit migration command. Verify migration history, existing data and grants on repeat execution. Start the API with the restricted DATABASE_URL only. Keep the existing readiness probe.
3. On rollback stop affected writers and revert application code while retaining the restricted runtime login, table and history. Correct grants or schema through a reviewed forward migration. Never drop audit data to revert code.
