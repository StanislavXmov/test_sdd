# Meeting room booking | OpenSpec experiment

A single-company booking service for finding available rooms, managing reservations and handling changes. **Phase: Propose.** The owner approved the stack, MVP boundary and roadmap. [Change 01](openspec/changes/initialize-application-workspace/proposal.md) awaits specification approval. There is no application to run, build, lint or test yet.

Start with [PROJECT_STATUS.md](PROJECT_STATUS.md) for the latest checkpoint, branch and next review. This public learning repository uses synthetic data. Never include real credentials, employee data or recovery links.

## Project map

- [Approved MVP audit](docs/exploration/mvp-audit.md) and [24-step roadmap](docs/exploration/roadmap.md)

- [Product](docs/exploration/product.md), [boundary scenarios](docs/exploration/edge-cases.md), [security](docs/exploration/security.md) and [remaining decisions](docs/exploration/open-questions.md)
- [Architecture](docs/exploration/architecture.md), [decision records](docs/decisions/README.md) and [GRID design system](docs/exploration/design-system.md)
- [Testing and traceability](docs/exploration/testing.md), [environments](docs/exploration/infrastructure.md) and [Git workflow](docs/exploration/git-workflow.md)

The planned pnpm and Turborepo workspace pairs React and Vite with a NestJS REST API and PostgreSQL. Only the OpenSpec tooling below is available today.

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
