# Testing and traceability | Explore

The owner selected the standard test strategy. No application checks have run. These are intended gates for future changes.

## Evidence per approved scenario

For each change, enumerate requirement and scenario headings from its OpenSpec deltas. In the verification report, map each scenario to a test path and test name, commit, command, result and evidence link. Include affected existing scenarios in regression runs. Count a scenario once even when several tests cover it. Report missing, skipped and failing cases separately. An empty inventory gives no coverage percentage.

| Example scenario from discovery | Planned evidence |
|---|---|
| Adjacent bookings | Vitest boundary tests and a real PostgreSQL insert |
| Simultaneous requests | Release 100 independent requests for one free room and slot together. Check one success, 99 conflicts and one persisted reservation. Repeat for one organizer across different rooms. |
| Restricted booking visibility | Supertest checks fields by role. Verify event payloads and rendered content for a different employee. |
| Revoked session | Block a user with two active sessions. Verify both lose server access even if SSE disconnects. |
| One-time activation | Exercise expiry, replacement, replay and concurrent redemption. Check logs for token leakage using synthetic data. |

## Checkpoint 3 regression cases

Use synthetic fixtures and a controlled clock for [boundary decisions](edge-cases.md). Include the last allowed day, exact quarter-hour versus one second later, early completion, a meeting in progress during account blocking and a capacity reduction with conflicting bookings. Verify equipment loss notifications, duration-preserving transfers and grouped list isolation.

Race two stale edits, replace one booking in a preview without changing the count, retry a bulk action and attempt simultaneous last-admin demotions. Check persisted state and event counts. Test activation and reset separately at their distinct expiry boundaries, unblocking before first activation and CLI recovery reissue.

## Basic security automation

The owner selected the basic security toolset for the public repository. Plan pnpm audit, Gitleaks, ESLint security rules, Vitest and Supertest for [access policies](security.md). Cover throttling across restarts, silent SSE traffic during idle expiry, role revocation, reauthentication and restricted response fields. Keep reports free of secrets. No automatic scanner or merge gate is currently configured. Confirm severity thresholds before enabling CI.

Dedicated container scanning, mandatory CodeQL, SBOM generation and Dependabot automation are outside this baseline. The broader standard test strategy below still applies.

## Layers and targets

- Vitest covers logic, shared schemas and time boundaries. Testing Library exercises user interactions and form errors.
- Testcontainers runs migrations and transaction tests on isolated PostgreSQL. Supertest exercises NestJS REST responses, validation and access control.
- Playwright covers critical journeys on desktop and mobile layouts. Use Storybook with Playwright for selected visual comparisons and axe-core plus keyboard checks for accessibility. Review baselines against [GRID](design-system.md).
- Run k6 before release against the [workload and API budgets](product.md). Record environment, dataset, duration, request mix, error counts and p95 by operation. Measure SSE delivery separately.

Targets are 100% automated mapping of approved scenarios, at least 90% line and 85% branch coverage of business logic, and at least 80% application line coverage. Require zero failing tests, critical regressions and double bookings. An unexecuted test provides no passing evidence. Record exclusions and unresolved risks before requesting approval.
