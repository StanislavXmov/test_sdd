# OpenSpec development experiment

Explore is active. The Product Owner has yet to select a product, MVP or application stack. There is no application to run, build, lint or test yet.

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
