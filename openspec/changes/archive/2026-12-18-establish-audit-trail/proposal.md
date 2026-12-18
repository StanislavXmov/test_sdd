# Proposal

## Why

The first administrator provisioning command in step 04 needs a durable record of who acted and what happened. A shared audit writer can protect that record without storing activation links or private meeting content.

## What Changes

- Persist append-only events with historical actors, outcomes, related operation IDs and minimal field changes.
- Commit successful writes with their events. Record unsuccessful attempts independently and signal audit loss while preserving the original failure.
- Restrict fields by event and check values for secrets before recording them.
- **BREAKING** Separate runtime and migration database credentials. Update local setup and test existing volumes as well as clean installs.

### Approved follow-up within Change 03

The implementation at `42c4df4` passed local verification. Before step 04 reuses the writer, isolate audit and health in NestJS feature modules with explicit public exports. Separate application startup, shared helpers and database infrastructure. Enforce import boundaries in lint and colocate unit tests while keeping integration tests, browser journeys and fixtures outside production output.

This revision follows [ADR 0008](../../../../docs/decisions/0008-backend-module-architecture.md). It preserves all six audit requirements and 17 scenarios. It adds no endpoints, business workflows, schema changes or credential changes beyond the verified implementation. The Product Owner approved this revision on 2026-12-18.

## Capabilities

### New Capabilities

- `audit-trail` covers protected event storage, privacy, transaction boundaries and failure handling.

### Modified Capabilities

None.

## Impact

The API, PostgreSQL migrations, local configuration, setup instructions and isolated verification suite change. Existing health contracts and explicit migration behavior stay intact. Use synthetic callers until feature changes introduce real producers. Account workflows, browser changes, audit browsing and filtering (step 22), export, automated deletion and external monitoring infrastructure are outside this change.
