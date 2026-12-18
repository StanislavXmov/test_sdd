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
- [x] 4.2 Map every scenario to evidence in docs/verification/establish-audit-trail.md following the [test plan](../../../docs/exploration/testing.md). Record review findings, gaps and skipped checks. Verify the scenario inventory against the report.
