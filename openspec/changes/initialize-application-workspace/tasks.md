# Tasks

## 1. Workspace and installation

- [ ] 1.1 Smoke-test and pin Node, pnpm and the PostgreSQL image. Document prerequisites and verify versions on Windows and Linux.
- [ ] 1.2 Create the three TypeScript workspace packages and root lockfile. Automate clean frozen install and manifest drift checks in disposable copies, asserting unchanged tracked files and isolated OpenSpec tooling.
- [ ] 1.3 Configure Turbo, ESLint security rules, type checks and builds. Run root commands and verify an intentional type error in a fixture fails the check. Document tested commands.

## 2. Database and configuration

- [ ] 2.1 Add ignored local configuration, an example and server validation. Test absent and malformed settings with synthetic markers and assert nonzero exit without value leakage.
- [ ] 2.2 Add loopback Compose and document infrastructure commands. Verify the database accepts queries and a development fixture survives stop and restart.
- [ ] 2.3 Add and document the explicit Drizzle baseline migration. Test fresh and repeat execution, sentinel preservation, no startup migration and redacted connection failure against disposable targets.

## 3. Health contracts and browser

- [ ] 3.1 Define Zod contracts and OpenAPI snapshot. Test strict response shapes and verify a changed response code breaks the drift check.
- [ ] 3.2 Implement NestJS probes and document their limits. Verify public status codes, bodies and headers with Supertest during PostgreSQL outage and recovery. Test stalled acquisition and query deadlines with controlled timers and check pool cleanup.
- [ ] 3.3 Add the Russian React shell, Vite proxy and root development command. Document startup and verify same-origin readiness in Playwright. Check built web assets for synthetic secret markers.

## 4. Verification and handoff

- [ ] 4.1 Connect root verification and document its gates. Automate successful and failing runs, checking exit status, gate identification and isolation from development data.
- [ ] 4.2 Configure GitHub Actions for both triggers in the design. Test workflow structure, frozen install, verification, strict validation, scanner failures and severity thresholds. Document CI policy and distinguish local checks from hosted run evidence.
- [ ] 4.3 Reproduce the README sequence from a clean checkout and run uncached verification and strict OpenSpec validation. Map every scenario to test, revision, command, outcome and evidence per the test plan. Report skipped checks and remaining risks.
