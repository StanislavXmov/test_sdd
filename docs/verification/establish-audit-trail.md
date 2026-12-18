# Change 03 verification | 2026-12-18

Baseline implementation `42c4df4` followed by architecture approval `9ce1584`. Refactor `2135229` on [draft PR #3](https://github.com/StanislavXmov/test_sdd/pull/3) passed [Linux verification](https://github.com/StanislavXmov/test_sdd/actions/runs/50338673962/job/155285119194), including Gitleaks, the high-severity dependency audit and pnpm verify. See the [approved scenarios](../../openspec/specs/audit-trail/spec.md) and [design](../../openspec/changes/archive/2026-12-18-establish-audit-trail/design.md).

## Reproduction and results

Windows x64, Node 22.24.0, pnpm 11.1.1, Docker 27.4.0 with the [pinned PostgreSQL image](../../compose.yaml). Run `pnpm verify` per [README](../../README.md). The original run passed ESLint including security checks, fresh type checks (0/4 cached), builds (0/3 cached), Storybook build, 80 Chromium checks, 27 Vitest tests in six files (19:02:10 MSK, 26.16 s), and the browser bundle marker check. Storybook reported module directive warnings. Both `openspec.cmd validate establish-audit-trail --strict` and `openspec.cmd validate --all --strict` passed (one change, three durable specs).

[Startup tests](../../apps/api/test/integration/startup.test.mjs) and [probe tests](../../apps/api/src/modules/health/health.service.spec.ts) cover invalid and unreachable settings, redacted failure output, OpenAPI compatibility and the probe deadline. The [database test](../../apps/api/test/integration/database.test.mjs) exercises fresh installation, upgrade from migration 0000, repeat migration, outage and recovery. The [browser test](../../apps/api/test/e2e/browser.test.mjs) exercises the development proxy separately. All database work used synthetic credentials and isolated databases. No developer volume was migrated.

## ADR 0008 refactor

The post-refactor `pnpm verify` run passed fresh type checking (0/4 cached), builds (0/3 cached), lint, Storybook, 80 GRID cases, 40 Vitest tests in 12 files (19:26:13 MSK, 22.99 s) and the bundle marker check. Strict change and inventory validation passed. Comparing the audit delta and migrations to `42c4df4` showed no changes.

| Task | Evidence and observed result |
|---|---|
| 5.1 | Moved the old generated API output aside and ran `pnpm --filter @rooms/api build`. Node loaded dist/app.module.js. The fresh output contained no spec files, fixture references or unresolved aliases. tsx loaded src/app.module.ts. The [composition test](../../apps/api/src/app.module.spec.ts) resolved a feature alias through Vitest. The pinned MIT-licensed tsc-alias 1.8.16 rewrites emitted paths at build time. |
| 5.2 | Startup tests and the isolated database test exercised the relocated compiled migrator and runtime grants. No new migration was needed. |
| 5.3 | The composition test checked one shutdown for the owned pool and caller ownership of an injected pool. The health tests covered deadlines, HTTP contracts and recovery. |
| 5.4 | [Audit integration](../../apps/api/test/integration/audit-database.mjs) resolved AuditWriter from a Nest application context without an HTTP listener. The public error constructors preserved refusal classification. See the 17 rows below. |
| 5.5 | `pnpm exec vitest list apps/api --filesOnly` returned five unit files, two integration files and one E2E file exactly once each. Separate runs passed 14 unit and 12 integration and browser cases. |
| 5.6 | The first [boundary rule](../../scripts/api-boundaries.mjs) misclassified external packages. Restricting path resolution to file paths and known aliases fixed it. All [11 lint cases](../../scripts/api-boundaries.test.mjs) passed. ESLint on stdin with a health import of ../audit/audit.repository returned exit code 1. Static checks do not analyze computed runtime imports. |
| 5.7 | Full verification and documentation link checks passed. The report matches every approved requirement and scenario name. |

## Scenario evidence

All rows use the command and revision above. Unit names refer to [event](../../apps/api/src/modules/audit/audit.event.spec.ts), [redaction](../../apps/api/src/modules/audit/audit.redaction.spec.ts) and [writer](../../apps/api/src/modules/audit/audit.writer.spec.ts) specs. DB denotes the test `isolated migrations, outage, recovery and audit` in [database.test.mjs](../../apps/api/test/integration/database.test.mjs), including its [auditScenarios assertions](../../apps/api/test/integration/audit-database.mjs). Runtime grants are exercised in its privileges helper. Each scenario is counted once.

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
- The [migration](../../apps/api/drizzle/0001_audit.sql) keeps the baseline intact and requires a restricted login. Owners remain privileged. The application can append records, so restrict credentials and trust only server-defined policies. The [projection](../../apps/api/src/modules/audit/audit.event.ts) accepts scalar snapshots and checks known secret patterns. Free text can still contain unrecognized secrets.
- The [writer](../../apps/api/src/modules/audit/audit.writer.ts) stages one insert per event in one transaction. Batch cost grows with event count. Concurrent command grouping was checked with a one-client runtime pool and independent observation connection. No throughput benchmark was run. Independent recording has a two-second deadline and a process-local loss counter. Unknown commit outcomes require reconciliation.
- This change provides an internal interface. The tests simulate business callers and notifications. No live account, booking, audit browsing or delivery flow exists yet. The local Compose and interactive password setup were documented, with database behavior tested through Testcontainers. Existing local credentials require the documented transition.
- Scenario mapping covers 17 of 17. Numeric line and branch coverage was not collected. Linux-only PNG comparisons, hosted CI, Gitleaks and dependency audit were not run in this Windows verification.
