# Change 01 verification | 2026-12-17

Revision for every row: the implementation snapshot based on approved plan `dc22610` on branch `change/initialize-application-workspace`. An isolated temporary Git index and checkout-index reproduced the pending files before commit. Identify the implementation commit with `git log -1 --diff-filter=A -- apps/api/src/health.ts`. Repeat the checks against the committed revision before archive. Hosted CI passed for head 670c2a4 in [draft PR #1](https://github.com/StanislavXmov/test_sdd/pull/1) via [verify](https://github.com/StanislavXmov/test_sdd/actions/runs/50097018627/job/154458274173) (80 seconds).

## Reproduction and evidence

Windows x64, Node 22.24.0, pnpm 11.1.1, Docker Desktop Linux engine 27.4.0, PostgreSQL 17.12. Node and pnpm versions also verified in a Linux Node container. Use the [README](../../README.md) sequence. Clean frozen installation succeeded. The common command for all rows is `pnpm verify`. The clean checkout run at 18:54:26 MSK (test start) passed all four test files and ten tests in 13.98 seconds. Turbo reported zero cache hits for both type checking and builds. Browser assets passed the synthetic marker check. Links below identify test sources. Results are local observations.

| Evidence | Automated test name |
|---|---|
| [W](../../scripts/workspace.test.mjs) | clean frozen install, type error, failed gate and manifest drift |
| [H](https://github.com/StanislavXmov/test_sdd/blob/670c2a4ebab57dff6b538ae2c5e3276cb77febee/apps/api/test/health.test.mjs) | reject invalid settings, unreachable migration target is redacted, deadline includes acquisition, strict health responses and OpenAPI snapshot |
| [D](https://github.com/StanislavXmov/test_sdd/blob/670c2a4ebab57dff6b538ae2c5e3276cb77febee/apps/api/test/database.test.mjs) | isolated migrations, outage, recovery and browser, including [Chromium checks](../../apps/web/smoke.mjs) |
| [C](../../scripts/workflow.test.mjs) | CI policy requires all gates and propagates scanner failures |

## Scenario mapping

| Requirement | Scenario | Evidence | Local result |
|---|---|---|---|
| Reproducible installation | Clean installation | W | Pass, unchanged input files and isolated tooling |
| Reproducible installation | Dependency drift | W | Pass, frozen install rejected changed manifest |
| Local development | Local stack starts | D | Pass, Russian page and same-origin HTTP 200 |
| Local development | Invalid settings | H | Pass, missing and malformed settings rejected without marker |
| Explicit database migrations | Fresh database and repeat execution | D | Pass, one journal row and sentinel preserved |
| Explicit database migrations | Unavailable migration target | H | Pass, nonzero exit with redaction |
| Verification workflow | Healthy revision | [Verification runner](../../scripts/verify.mjs), D, H | Pass, fresh checks with isolated database |
| Verification workflow | Failed gate | W | Pass, TS2322 stopped verification at typecheck |
| Verification workflow | CI policy | C, [workflow](../../.github/workflows/verify.yml) | Local structure and hosted PR run passed, master push untested |
| Process liveness | Database outage | D | Pass, 200 with no-store during pause |
| Database readiness | Successful probe | D | Pass, 200 with strict body |
| Database readiness | Failed or stalled probe | D, H | Pass, 503 during pause, acquisition and query share deadline |
| Database readiness | Database recovers | D | Pass, 200 after unpause on the same API instance |

## Additional checks and limits

- Compose stop and restart preserved a synthetic sentinel of 42. The actual root commands `pnpm infra:up`, `pnpm db:migrate`, `pnpm dev`, and `pnpm infra:down` worked using disposable environment variables. The proxy returned ready. No persistent development credentials were created.
- Gitleaks v8.24.2 reported no findings in six commits or the clean source checkout. A missing scan directory returned exit 1. `pnpm audit --audit-level high` exited 0 with six moderate findings affecting esbuild, uuid, minimatch and glob. Review compatible upgrades. ESLint 9 emitted a deprecation warning during install.
- Strict OpenSpec validation passed. No earlier durable scenarios exist. No failing local scenarios remain. The Linux PR workflow passed. The master push trigger, coverage percentages and release workload measurements remain unverified. GitHub reported that checkout and setup-node v4 were forced to run on Node 24.
- Review found a test harness incompatibility with the installed Testcontainers API. The corrected test pauses only its own container using Docker CLI and resumes it in a finally block. Public responses expose fixed statuses only. The database deadline includes waiting for a connection. Local HTTP is limited to loopback before authentication work.
