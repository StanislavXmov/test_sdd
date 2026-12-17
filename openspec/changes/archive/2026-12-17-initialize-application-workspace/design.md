# Design

## Context

[Step 01](../../../../docs/exploration/roadmap.md) starts from a documentation repository with a Windows-only OpenSpec bootstrap. There is no application schema, runtime or pipeline to migrate. See [proposal](proposal.md).

## Goals / Non-Goals

Exercise the real browser-to-API path and an isolated PostgreSQL instance. Keep the first vertical check small. No account data, business tables, GRID assets, public Swagger UI, production proxy, automated deployment or load targets enter this change.

## Decisions

1. **Workspace.** Follow [ADR 0001](../../../../docs/decisions/0001-application.md). Use pnpm workspaces for `apps/web`, `apps/api` and `packages/contracts` with a single application lockfile. Turborepo orders builds after contract compilation. Separate package installs would allow contract drift. Pin exact Node and pnpm versions and a PostgreSQL image digest after a compatibility smoke test during Apply. Use the same pins on Windows and Linux. Preserve the npm lock under `.tools`. Linux CI installs OpenSpec CLI 2.4.1 separately with telemetry disabled.
2. **Local boundary.** Follow [ADR 0002](../../../../docs/decisions/0002-access.md). Serve a minimal React page via Vite with a relative readiness request and proxy `/api` to loopback NestJS. This avoids separate browser origins and CORS configuration. Use loopback HTTP for these anonymous probes only. Require locally trusted HTTPS before secure session work. Validate server-only `DATABASE_URL` using Zod before binding. Keep synthetic credentials in ignored local settings and ephemeral test environments. Ship a placeholder-only example and redact startup and migration errors.
3. **Storage.** Run development PostgreSQL in Compose with loopback binding and a persistent volume. Use node-postgres and Drizzle with explicit reviewed Drizzle Kit SQL migrations. Create an empty application schema as the first migration and keep the migration journal separate. Automatic startup synchronization would obscure schema changes. Start with a lazy pool so temporary outages allow liveness checks. Readiness runs SELECT 1 with a shared two-second deadline for acquisition and query, releasing or destroying timed-out clients. A TCP-only check misses query failures. Readiness measures connectivity only.
4. **Contract.** Share strict Zod response schemas and inferred types. Generate OpenAPI components from those schemas and register the two paths and response codes explicitly. Compare the deterministic document to a reviewed snapshot and validate actual Supertest responses against the contracts. Handwritten duplicate response schemas would require independent maintenance. Use fixed 503 payloads for all probe failures.
5. **Evidence.** Follow [ADR 0004](../../../../docs/decisions/0004-delivery.md). Offer `pnpm infra:up`, `infra:down`, `db:migrate`, `dev`, `build`, `lint`, `typecheck`, `test` and `verify` at the root. Run Vitest, Supertest, disposable PostgreSQL via Testcontainers and one Playwright Chromium smoke journey. CI uses Linux with read-only repository permissions and synthetic data. Fail on any failed gate, Gitleaks finding, high or critical pnpm audit finding or unavailable scanner. Lower severities remain visible. A report-only policy would allow severe findings through. Enforce ESLint security rules. Run stateful tests and security checks fresh. Defer broader visual and browser suites until UI work.

## Risks / Trade-offs

- Cached results can hide regressions. Disable cache reuse for evidence runs and declare contract inputs for normal builds.
- Windows command differences can break onboarding. Use cross-platform scripts and reproduce the README from a clean checkout.
- Docker or registry outages can block verification. Report the failed prerequisite and rerun before claiming coverage.
- Public probes can disclose internals. Assert exact bodies and headers, including error paths. Never include connection details in client bundles or artifacts.

## Migration Plan

Install from the frozen lockfile, start development infrastructure, migrate an empty database explicitly, launch both apps and verify. On failure stop processes and Compose while retaining the volume. Revert to the prior workspace revision through normal Git review and use a separate disposable database for retries. No existing business data requires conversion.
