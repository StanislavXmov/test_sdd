# Change 03 verification | 2026-12-18

Local working tree on `change/establish-audit-trail` based on planning commit `b273494`. Identify the first implementation revision with `git log -1 --diff-filter=A -- apps/api/src/audit.ts`. See the [approved scenarios](../../openspec/changes/establish-audit-trail/specs/audit-trail/spec.md) and [design](../../openspec/changes/establish-audit-trail/design.md).

## Reproduction and results

Windows x64, Node 22.24.0, pnpm 11.1.1, Docker 27.4.0 with the [pinned PostgreSQL image](../../compose.yaml). Run `pnpm verify` per [README](../../README.md). Passed ESLint including security checks, fresh type checks (0/4 cached), builds (0/3 cached), Storybook build, 80 Chromium checks, 27 Vitest tests in six files (19:02:10 MSK, 26.16 s), and the browser bundle marker check. Storybook reported module directive warnings. Both `openspec.cmd validate establish-audit-trail --strict` and `openspec.cmd validate --all --strict` passed (one change, three durable specs).

[Health tests](../../apps/api/test/health.test.mjs) cover invalid and unreachable settings, redacted failure output, OpenAPI compatibility and the probe deadline. The [database test](../../apps/api/test/database.test.mjs) exercises fresh installation, upgrade from migration 0000, repeat migration, outage and recovery, and browser smoke. All database work used synthetic credentials and isolated databases. No developer volume was migrated.

## Scenario evidence

All rows use the command and revision above. Unit names refer to [audit.test.mjs](../../apps/api/test/audit.test.mjs). DB denotes the test `isolated migrations, outage, recovery and browser` in [database.test.mjs](../../apps/api/test/database.test.mjs), including its [auditScenarios assertions](../../apps/api/test/audit-database.mjs). Runtime grants are exercised in its privileges helper. Each scenario is counted once.

| Requirement | Scenario | Evidence | Result |
|---|---|---|---|
| Historical event identity | Role changes later | Unit actor snapshots and inconsistent identities, DB persisted ADMIN | Pass |
| Historical event identity | Non-user actors | Unit actor snapshots and inconsistent identities, DB CLI, ANONYMOUS and SYSTEM | Pass |
| Historical event identity | Inconsistent actor | Unit actor snapshots and inconsistent identities, DB constraint violations | Pass |
| Historical event identity | Related events and concurrent operations | DB overlapping calls, three distinct event IDs, shared UUID and independent CLI UUID | Pass |
| Protected persistence | Runtime privileges | DB privileges, read and append allowed, five mutations, schema creation and role switch denied | Pass |
| Protected persistence | Repeat migration | DB privileges, exact row equality after rerun and two distinct journal timestamps | Pass |
| Minimal event data | Creation and edit | Unit creation, edit, explicit null, excluded-only changes and unknown policies, DB capacity delta | Pass |
| Minimal event data | No reportable change | Unit creation, edit, explicit null, excluded-only changes and unknown policies | Pass |
| Minimal event data | Unexpected payload | Same projection unit test, DB private marker search and unregistered related action | Pass |
| Sensitive value checks | Unsafe explanation or comment | Unit reject unsafe user values and mask generated text, DB rejected comment, no work or additional notification | Pass |
| Sensitive value checks | Safe explanation and comment | Unit safe explanation and comment remain separate, DB independent columns and simulated notification | Pass |
| Sensitive value checks | Automated text | Unit reject unsafe user values and mask generated text, DB generated_text marker | Pass |
| Atomic success | Successful transaction | DB invisible staged event followed by committed business row and three events on separate connection | Pass |
| Atomic success | Partial audit failure | DB failing final constraint and invalid final action, no partial success, no business effects | Pass |
| Atomic success | Business rollback | DB callback abort after writes and deferred constraint violation at commit | Pass |
| Unsuccessful attempts | Independent attempt record | DB one-client pool, operation ID retained across rollback, approved and suppressed codes | Pass |
| Unsuccessful attempts | Audit unavailable | DB two forced attempt failures, unit timeout preserves failure and releases a late checkout without writing | Pass |

## Review and limitations

- An initial integration run recorded DENIED as FAILURE because the test loaded a separate constructor. Importing the exceptions through the writer entry point fixed the identity check. The repeat run verified both outcomes. The lost commit response test also prevents an unsupported FAILURE claim.
- The [migration](../../apps/api/drizzle/0001_audit.sql) keeps the baseline intact and requires a restricted login. Owners remain privileged. The application can append records, so restrict credentials and trust only server-defined policies. The [projection](../../apps/api/src/audit-event.ts) accepts scalar snapshots and checks known secret patterns. Free text can still contain unrecognized secrets.
- The [writer](../../apps/api/src/audit.ts) stages one insert per event in one transaction. Batch cost grows with event count. Concurrent command grouping was checked with a one-client runtime pool and independent observation connection. No throughput benchmark was run. Independent recording has a two-second deadline and a process-local loss counter. Unknown commit outcomes require reconciliation.
- This change provides an internal interface. The tests simulate business callers and notifications. No live account, booking, audit browsing or delivery flow exists yet. The local Compose and interactive password setup were documented, with database behavior tested through Testcontainers. Existing local credentials require the documented transition.
- Scenario mapping covers 17 of 17. Numeric line and branch coverage was not collected. Linux-only PNG comparisons, hosted CI, Gitleaks and dependency audit were not run in this Windows verification.
