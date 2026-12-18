# Tasks

## 1. Database boundary

- [x] 1.1 Separate migration and runtime configuration, document role provisioning and update example settings. Exercise fresh and existing local setups and verify invalid settings fail without exposing values.
- [x] 1.2 Add the audit migration and grants. Extend apps/api/test/database.test.mjs to verify each migration runs once, pre-existing data and events survive reruns and invalid actors and outcomes fail.
- [x] 1.3 Connect as the restricted runtime login in isolated PostgreSQL. Prove insert and read access, denied mutation and DDL, no owner escalation and unchanged health behavior.

## 2. Event construction

- [x] 2.1 Define trusted operation and event identities, actor snapshots and outcomes. Test all four actors, missing roles, unknown targets, role changes and concurrent operation grouping.
- [x] 2.2 Implement per-action field projection and comparison. Test creation, changed values, clearing a value, empty changes, nested unknown fields and unregistered actions using synthetic policies.
- [x] 2.3 Validate allowed values before side effects. Test safe D4 fields, unsafe user text and automated redaction with mixed case, whitespace and benign controls. Inspect errors and captured diagnostics for synthetic markers.

## 3. Transaction integration

- [x] 3.1 Add the internal audited command boundary. Verify committed rows from a second connection and force business rollback, missing events and a failing final event in a batch.
- [x] 3.2 Record DENIED and FAILURE independently. Verify persistence after rollback, original operation IDs, bounded audit failure handling, one safe diagnostic and one counter increment per lost attempt.
- [x] 3.3 Exercise the writer with synthetic callers under the runtime role. Check persisted rows, logs and simulated notification output for private markers and verify unsafe input prevents side effects. Document the internal usage contract and its limits.

## 4. Integrated verification

- [x] 4.1 Run pnpm verify and strict OpenSpec validation for the change and full inventory. Confirm migration, health, API contract and browser regression results.
- [x] 4.2 Map every scenario to evidence in docs/verification/establish-audit-trail.md following the [test plan](../../../../docs/exploration/testing.md). Record review findings, gaps and skipped checks. Verify the scenario inventory against the report.

## 5. Approved backend refactor

Groups 1–4 describe the verified implementation at `42c4df4`. The Product Owner approved group 5 and [ADR 0008](../../../../docs/decisions/0008-backend-module-architecture.md) on 2026-12-18.

- [x] 5.1 Configure API aliases and separate test type checking from production emission. Verify source resolution in tsx and Vitest, compiled imports in Node and a clean build without test files or unresolved aliases.
- [x] 5.2 Move configuration, pool ownership and explicit migration startup into infrastructure. Update scripts and database test paths. Verify fresh, upgrade and repeat migrations, restricted grants and invalid settings without secret output.
- [x] 5.3 Extract AppModule and the health feature. Colocate probe unit specs. Verify application shutdown, public health responses, database outage, recovery and the two-second deadline.
- [x] 5.4 Split the audit feature and register its public providers. Colocate event, redaction and writer specs. Resolve the writer through NestJS without HTTP and verify actor snapshots, private fields, shared exception identity, rollback and independent attempts.
- [x] 5.5 Separate integration, E2E and fixture files. Update compiled entry points and verify Vitest discovers each migrated test once, including isolated PostgreSQL and Chromium smoke tests.
- [x] 5.6 Enforce public feature boundaries with ESLint. Demonstrate passing local and public imports and failing deep aliases, relative bypasses, self-imports, type imports and private re-exports. Confirm violations fail the lint gate.
- [x] 5.7 Update README paths and verification evidence. Run pnpm verify, strict change and inventory validation. Match all 17 unchanged audit scenarios to current tests and report health, migration and build regressions or skipped checks.
