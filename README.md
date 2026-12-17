# Meeting room booking | OpenSpec experiment

A single-company booking service for finding available rooms, managing reservations and handling changes. [Change 01](openspec/changes/archive/2026-12-17-initialize-application-workspace/proposal.md) provides the application workspace and health checks. See [local verification](docs/verification/initialize-application-workspace.md).

## Application prerequisites

Use Node 22.24.0, pnpm 11.1.1 and Docker with Linux containers and Compose v2. The digest in compose.yaml pins PostgreSQL 17.12. Windows PowerShell users can invoke pnpm.cmd. Use the same Node and pnpm versions on Linux.

Start with [PROJECT_STATUS.md](PROJECT_STATUS.md) for the latest checkpoint, branch and next review. This public learning repository uses synthetic data. Never include real credentials, employee data or recovery links.

Install with `pnpm install --frozen-lockfile`. Copy `.env.example` to an ignored `.env` and supply the same random local alphanumeric password in both places. Use fresh synthetic credentials only.

Run `pnpm infra:up`, `pnpm db:migrate` and `pnpm dev` in order. Open http://127.0.0.1:5173. Stop both apps with Ctrl+C and run `pnpm infra:down` to retain the volume. The explicit migration creates the rooms schema once. API startup never applies migrations.

Public GET probes at `/api/health/live` and `/api/health/ready` indicate process liveness and database connectivity. Readiness returns 503 on failure or a two-second acquisition and query timeout. It does not check the schema. Use loopback HTTP only for this anonymous shell.

## GRID catalog

With the same Node and pnpm versions, run `pnpm install --frozen-lockfile` and `pnpm storybook`. Open http://127.0.0.1:6006. Run `pnpm storybook:build` to generate apps/web/storybook-static. Neither command needs Docker, an environment file or the API.

Run `pnpm storybook:test` after the static build and Chromium installation. The same browser checks run in `pnpm verify` and GitHub Actions. Linux also requires exact PNG matches against [20 approved views](apps/web/baselines) at 360 and 1440 px with packaged fonts. A mismatch saves the actual image in `test-results/grid` and fails the gate. Windows runs the interaction, layout and accessibility checks only for the catalog.

For a new visual review, run `node apps/web/catalog.mjs --capture` on Linux with the matching Playwright Chromium version. This separate command writes candidates to `test-results/grid` without comparing or replacing approved images. Review differences with the Product Owner before updating references. See [Change 02 evidence](docs/verification/establish-grid-foundations.md).

## Verification

Install Chromium with `pnpm exec playwright install chromium --only-shell`. Run `pnpm verify` for fresh lint, type checking, builds, Vitest, contract comparison, isolated PostgreSQL and Chromium tests. Stop development servers first to free ports 3000 and 5173. Tests use Docker and the pnpm store populated during installation. Run `pnpm lint`, `pnpm typecheck`, `pnpm build` and then `pnpm test` for individual checks. Tests use compiled API and contracts.

GitHub Actions runs frozen installation, verification, strict OpenSpec validation, Gitleaks and `pnpm audit --audit-level high` on pull requests and master pushes. Secret findings, high or critical vulnerabilities and scanner errors fail CI. Review lower severities separately.

## Project map

- Current specifications for [application workspace](openspec/specs/application-workspace/spec.md), [GRID foundations](openspec/specs/grid-foundations/spec.md) and [service health](openspec/specs/service-health/spec.md)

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
