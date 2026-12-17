# Environments and operations | Explore

The owner selected hybrid development and local rehearsal of a production Docker Compose configuration. No application containers, public host or deployment pipeline have been provisioned.

| Environment | Where components run | Isolation |
|---|---|---|
| Development | Local Node.js, pnpm, Turborepo, Vite, NestJS and Storybook. PostgreSQL in Compose. | Development data and repeatable fixtures |
| Integration tests | Test runner with PostgreSQL via Testcontainers | Disposable databases independent of developer data |
| Production rehearsal | Local Compose stack serving static web assets, reverse proxy, API and PostgreSQL | Dedicated persistent data volume and environment configuration |

## Reproducibility and release rehearsal

Pin Node.js, pnpm and database image versions. Use one pnpm lockfile for the application workspace. The existing npm lockfile under `.tools` belongs to OpenSpec. Provide a secret-free environment example and validate configuration with Zod at startup.

Planned commands include `pnpm infra:up`, `pnpm infra:down`, `pnpm db:migrate`, `pnpm db:seed`, `pnpm dev`, `pnpm storybook` and `pnpm verify`. They are design targets only. Publish tested instructions in the root README once implemented.

Plan multi-stage builds. Serve static assets at / and forward /api, including SSE, on the same origin. Check streaming without proxy buffering and verify HTTPS cookie behavior. Exercise migrations, readiness, persistence across restart and rollback. No automated production deployment or external hosting is in scope. See [CI policy](git-workflow.md).

## Secrets by environment

Use ignored local environment files for development, ephemeral test credentials, GitHub Actions Secrets for CI and Docker Compose secrets for production rehearsal. Protect host files and separate values across environments. Validate required configuration with Zod and fail startup on missing secrets. No working defaults. Exclude secrets from the client bundle, image layers, Git, logs and build artifacts. Plan a manual rotation procedure and immediately revoke and replace exposed values.

## Backup and recovery plan

Target RPO is six hours and RTO is one hour. Both are unverified. Schedule PostgreSQL custom-format dumps every six hours while running and before production migrations. Encrypt, verify integrity, record outcomes and rotate after 30 days. Keep archives outside the data volume and keys separate from archives. The local host remains a single point of failure.

Rehearse pg_restore weekly against an isolated database. Account for cluster roles separately. Invalidate restored sessions and one-time tokens before exposing the service. Document the age of the latest valid backup, restore duration, integrity checks and any missed schedules. Plan an independent storage location before corporate use. See [ADR 0007](../decisions/0007-recovery.md) and [retention](security.md).

Proposed pnpm commands are `db:backup`, `db:restore`, `db:backup:list`, `db:backup:verify` and `db:backup:rotate`. No backup jobs exist yet.

## Observability

Use Pino with nestjs-pino, JSON in production and readable local output. Correlate requests and centralized errors by request ID. Keep technical logs separate from the audit trail. Exclude credentials, cookies, tokens, activation and reset URLs, meeting titles and descriptions across proxy, API and CLI logs.

| Planned endpoint | Purpose |
|---|---|
| `/api/health/live` | Process liveness |
| `/api/health/ready` | Application readiness including database connectivity |
| `/api/metrics` | Restricted Prometheus-compatible exposition |

Track request counts, duration and errors, active SSE connections, connection pool usage, booking conflicts and booking creation latency. Avoid user identifiers and raw URLs as labels. Prometheus server, Grafana, Loki and distributed tracing remain deferred.
