# Meeting room booking | OpenSpec experiment

A single-company booking service for finding available rooms, managing reservations and handling changes. [Change 01](openspec/changes/archive/2026-12-17-initialize-application-workspace/proposal.md) provides the application workspace and health checks. See [local verification](docs/verification/initialize-application-workspace.md).

## Application prerequisites

Use Node 22.24.0, pnpm 11.1.1 and Docker with Linux containers and Compose v2. The digest in compose.yaml pins PostgreSQL 17.12. Windows PowerShell users can invoke pnpm.cmd. Use the same Node and pnpm versions on Linux.

Start with [PROJECT_STATUS.md](PROJECT_STATUS.md) for the latest checkpoint, branch and next review. This public learning repository uses synthetic data. Never include real credentials, employee data or recovery links.

Install with `pnpm install --frozen-lockfile`. Use two distinct random alphanumeric passwords and the URL formats shown in the templates, without query parameters. Keep both local files ignored.

1. Copy `.env.migration.example` to `.env.migration`. Set POSTGRES_PASSWORD and the password in MIGRATION_DATABASE_URL to the same synthetic owner password. For an existing volume move the existing owner credentials here. Changing the file cannot reset the volume password.
2. Keep only the restricted DATABASE_URL from `.env.example` in `.env`. Replace the placeholder with a different synthetic password. Remove any old exported connection settings from your shell.
3. Run `pnpm infra:up`. Once per fresh or upgraded cluster, open `docker compose --env-file .env.migration exec db psql -U rooms -d rooms`. Run `CREATE ROLE rooms_runtime LOGIN;`, then `\password rooms_runtime` and enter the runtime password at the prompts. Exit with `\q`. Use a dedicated login without ownership, memberships or privileged attributes.
4. Run `pnpm db:migrate`, then `pnpm dev`. Open http://127.0.0.1:5173. API startup never runs migrations. For later starts skip role creation. Stop both apps with Ctrl+C and run `pnpm infra:down` to retain the volume.

Public GET probes at `/api/health/live` and `/api/health/ready` indicate process liveness and database connectivity. Readiness returns 503 on failure or a two-second acquisition and query timeout. It does not check the schema. Use loopback HTTP only for this anonymous shell.

## Backend modules

Follow [ADR 0008](docs/decisions/0008-backend-module-architecture.md). [AppModule](apps/api/src/app.module.ts) composes database infrastructure, health and audit. Use direct relative imports inside each feature and its public alias from other features. Run `pnpm lint` to check boundaries. The [ESLint tests](scripts/api-boundaries.test.mjs) exercise allowed and forbidden imports.

Run `pnpm --filter @rooms/api typecheck` to check TypeScript including colocated unit specs. The API build excludes specs and rewrites aliases in JavaScript and declarations with tsc-alias. Keep TypeScript and Vitest mappings aligned. Run `pnpm exec vitest run apps/api/src` for unit tests. Run `pnpm exec vitest run apps/api/test` after building for isolated integration and browser tests with Docker and Chromium. Tests use [synthetic fixtures](apps/api/test/fixtures).

## Internal audit writer

See the [audit trail specification](openspec/specs/audit-trail/spec.md) and [Change 03 evidence](docs/verification/establish-audit-trail.md).

Import the [public API](apps/api/src/modules/audit/index.ts) through `@modules/audit`. Register trusted server-defined policies through `AuditModule.register` and inject `AuditWriter`. The default composition registers an empty map until a feature supplies actions. Each action defines its object type, a Zod object of permitted scalar fields, optional reason codes and its administrative or generated text policy. Never derive a policy from request fields. Omit credentials, request identifiers, meeting content and personal data from these schemas. See the [synthetic policies](apps/api/test/fixtures/audit.ts).

Call `run(actor, primary, related, work)` with verified actor metadata, preallocated UUIDs and complete approved snapshots. Use explicit nulls for cleared fields. Only pass trusted generated text through generatedText. Keep the internal comment out of notifications. The value checks catch recognizable patterns only. Validate business input and extend the checks as link formats evolve.

The writer stages events first. Within work use only the supplied query handle for transactional writes, check versions and affected rows, and throw Denied from the same module for refusals. Never issue transaction control in work. Send notifications only after confirmed commit. Map errors to safe responses without logging original exceptions. A failed independent attempt emits a fixed diagnostic and increments auditLossCount for this process. A lost commit response requires reconciliation before retry. The writer provides no automatic retry, public endpoint or protection against privileged database operators. Feature integrations follow in later changes.

## GRID catalog

With the same Node and pnpm versions, run `pnpm install --frozen-lockfile` and `pnpm storybook`. Open http://127.0.0.1:6006. Run `pnpm storybook:build` to generate apps/web/storybook-static. Neither command needs Docker, an environment file or the API.

Run `pnpm storybook:test` after the static build and Chromium installation. The same browser checks run in `pnpm verify` and GitHub Actions. Linux also requires exact PNG matches against [20 approved views](apps/web/baselines) at 360 and 1440 px with packaged fonts. A mismatch saves the actual image in `test-results/grid` and fails the gate. Windows runs the interaction, layout and accessibility checks only for the catalog.

For a new visual review, run `node apps/web/catalog.mjs --capture` on Linux with the matching Playwright Chromium version. This separate command writes candidates to `test-results/grid` without comparing or replacing approved images. Review differences with the Product Owner before updating references. See [Change 02 evidence](docs/verification/establish-grid-foundations.md).

## Verification

Install Chromium with `pnpm exec playwright install chromium --only-shell`. Run `pnpm verify` for fresh lint, type checking, builds, Vitest, contract comparison, isolated PostgreSQL and Chromium tests. Stop development servers first to free ports 3000 and 5173. Tests use Docker and the pnpm store populated during installation. Run `pnpm lint`, `pnpm typecheck`, `pnpm build` and then `pnpm test` for individual checks. Tests use compiled API and contracts.

GitHub Actions runs frozen installation, verification, strict OpenSpec validation, Gitleaks and `pnpm audit --audit-level high` on pull requests and master pushes. Secret findings, high or critical vulnerabilities and scanner errors fail CI. Review lower severities separately.

## Project map

- Current specifications for [application workspace](openspec/specs/application-workspace/spec.md), [GRID foundations](openspec/specs/grid-foundations/spec.md), [service health](openspec/specs/service-health/spec.md) and [audit trail](openspec/specs/audit-trail/spec.md)

- [Approved MVP audit](docs/exploration/mvp-audit.md) and [24-step roadmap](docs/exploration/roadmap.md)

- [Product](docs/exploration/product.md), [boundary scenarios](docs/exploration/edge-cases.md), [security](docs/exploration/security.md) and [remaining decisions](docs/exploration/open-questions.md)
- [Architecture](docs/exploration/architecture.md), [decision records](docs/decisions/README.md) and [GRID design system](docs/exploration/design-system.md)
- [Testing and traceability](docs/exploration/testing.md), [environments](docs/exploration/infrastructure.md) and [Git workflow](docs/exploration/git-workflow.md)

The pnpm and Turborepo workspace pairs React and Vite with a NestJS REST API and PostgreSQL. OpenSpec tooling is installed separately.

## Windows x64 setup

Use PowerShell from the repository root with Git and npm available. On a fresh checkout, restore the pinned CLI and runtime once.

```powershell
npm.cmd ci --prefix .tools --ignore-scripts --no-audit --no-fund
```

In each new shell, put the local tools first for this session. The bootstrap npm may warn about an older host Node. Verify the runtime before invoking OpenSpec.

```powershell
$env:Path="$PWD\.tools\node_modules\node-win-x64;$PWD\.tools\node_modules\.bin;$env:Path"
$env:OPENSPEC_TELEMETRY='0'
node -v
openspec.cmd --version
openspec.cmd doctor
openspec.cmd list --json
openspec.cmd list --specs
openspec.cmd validate --all --strict
```

Expected versions are Node 22.24.0 and OpenSpec 2.4.1. The toolchain is independent of the product stack. Project skills were generated with `openspec.cmd init --tools codex --scope project --profile core --language English`. Do not repeat initialization on checkout. Select openspec-explore in Codex Skills to resume discovery.

See [agent instructions](AGENTS.md) and the [experiment log](docs/experiment.md).
