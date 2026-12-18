# Design

## Context

The [proposal](proposal.md) prepares step 04. The first migration creates the rooms schema. The API and migrator share DATABASE_URL and local Compose initializes the rooms account. The isolated database test currently connects as postgres and assumes one migration. Follow [ADR 0001](../../../docs/decisions/0001-application.md), [ADR 0005](../../../docs/decisions/0005-security.md) and [ADR 0006](../../../docs/decisions/0006-concurrency.md).

## Goals / Non-Goals

Provide one internal transaction boundary usable by API and CLI callers. Prove it with synthetic operations against isolated PostgreSQL. Future producers own action definitions, authorization, retries and business validation. Keep health probes independent. Leave audit reads for administrators to step 22 and defer automated disposal under the [retention policy](../../../docs/exploration/security.md).

## Decisions

### Transactions and outcomes (03.1, 03.8, 03.9)

Use one checked-out connection for business writes and SUCCESS inserts. Require at least one event for a successful audited command. Validate the full operation before commit. Propagate write errors to roll back all changes. A separate queue would add delivery state and allow gaps between business commit and audit visibility.

On a known rollback or refusal, release the connection before a single bounded independent attempt to record DENIED or FAILURE. This avoids waiting on a connection held by the same caller. Preserve the original result even on timeout. Emit one fixed diagnostic and increment a process-local counter without payload labels. Avoid recursive logging. Proposed optional reason codes come from a closed action policy. Never serialize database errors. A lost commit acknowledgement is indeterminate. Avoid asserting rollback or appending a contradictory FAILURE without checking committed events by operation ID.

### Storage and access (03.2, 03.6, 03.7)

Use a rooms.audit_events table with UUID primary key, server timestamptz, indexed operation UUID, actor kind, nullable user ID and historical role, action, object type and optional ID, outcome, optional reason code, explanation, internal comment and optional JSONB before and after values. Enforce actor combinations and outcomes with constraints. Keep actor snapshots independent of future account changes. Generate a fresh operation UUID at the trusted command boundary and pass it explicitly. Timestamp matching is ambiguous under concurrency. A parent graph adds no value for grouping.

Separate the migration owner from a non-owner runtime login with schema usage and table SELECT and INSERT only. Deny privilege escalation through ownership, inherited privileges, role switching or public grants. No mutation methods or routes. Application checks alone leave accidental SQL writes possible. Hash chains would address a different threat. Database owners and fabricated inserts by a compromised writer remain outside this guarantee.

### Field policies (03.3–03.5)

Build events from typed, action-specific Zod projections with trusted metadata. Reject unknown actions and invalid shapes. Drop unlisted keys at every level. Compare projected values, preserving explicit nulls for cleared fields. Omit empty snapshots. Full snapshots would retain unrelated data. Keep [D4](../../../docs/exploration/mvp-audit.md) explanation and internal comment in distinct fields.

Check allowed text before side effects, including embedded activation and reset URLs, bearer credentials and password assignments with case and whitespace variants. Reject unsafe user text and record only safe refusal metadata. As a proposed default, replace unsafe generated text with [REDACTED]. Reject malformed identifiers instead of masking them. A denylist alone cannot protect newly introduced fields.

## Risks / Trade-offs

- Arbitrary secrets in prose may evade detection → constrain inputs and test synthetic positive and negative examples. Extend patterns alongside future link formats.
- Audit outages block successful changes and can lose failed attempts → exercise both paths and count losses locally. Counter state resets on restart.
- Shared local credentials defeat database restrictions → isolate migration configuration from the running service and verify effective grants with a real runtime connection.

## Migration Plan

1. Preserve the baseline migration. Document separate ignored runtime and migration settings for fresh and existing volumes. Provision the restricted login explicitly with synthetic credentials before grants. Use a migration-only connection setting with no fallback to runtime credentials.
2. Apply the additive migration through the explicit migration command. Verify migration history, existing data and grants on repeat execution. Start the API with the restricted DATABASE_URL only. Keep the existing readiness probe.
3. On rollback stop affected writers and revert application code while retaining the restricted runtime login, table and history. Correct grants or schema through a reviewed forward migration. Never drop audit data to revert code.
