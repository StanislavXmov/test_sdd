# Meeting room booking | OpenSpec experiment

A single-company booking service for finding available rooms, managing reservations and handling changes. [Change 01](openspec/changes/archive/2026-12-17-initialize-application-workspace/proposal.md) provides the application workspace and health checks. See [local verification](docs/verification/initialize-application-workspace.md).

## Application prerequisites

Use Node 22.24.0, pnpm 11.1.1 and Docker with Linux containers and Compose v2. The digest in compose.yaml pins PostgreSQL 17.12. Windows PowerShell users can invoke pnpm.cmd. Use the same Node and pnpm versions on Linux.

Start with [PROJECT_STATUS.md](PROJECT_STATUS.md) for the latest checkpoint, branch and next review. This public learning repository uses synthetic data. Never include real credentials, employee data or recovery links.

Install with `pnpm install --frozen-lockfile`. Use two distinct random alphanumeric passwords and the URL formats shown in the templates, without query parameters. Keep both local files ignored.

1. Copy `.env.migration.example` to `.env.migration`. Set POSTGRES_PASSWORD and the password in MIGRATION_DATABASE_URL to the same synthetic owner password. For an existing volume move the existing owner credentials here. Changing the file cannot reset the volume password.
2. Copy `.env.example` to `.env`. Use a different synthetic password in the restricted DATABASE_URL. Generate RATE_LIMIT_KEY and CSRF_SIGNING_KEY independently with a secure password manager (32 random bytes each, 64 hexadecimal characters). Keep these server-only values out of logs, source control and browser settings. Remove stale exported settings. Share keys consistently between API instances. Rotate signing keys to invalidate proofs and coordinate rate key rotation because it resets active counters.
3. Run `pnpm infra:up`. Once per fresh or upgraded cluster, open `docker compose --env-file .env.migration exec db psql -U rooms -d rooms`. Run `CREATE ROLE rooms_runtime LOGIN;`, then `\password rooms_runtime` and enter the runtime password at the prompts. Exit with `\q`. Use a dedicated login without ownership, memberships or privileged attributes.
4. Install mkcert (Windows: `winget install --id FiloSottile.mkcert --exact`, Linux: install mkcert and libnss3-tools). Run `mkcert -install` once on a trusted development machine. This adds a local certificate authority to your trust store. Keep its private key private. From the repository root create the ignored directory with `mkdir .certs` and issue `mkcert -cert-file .certs/localhost.pem -key-file .certs/localhost-key.pem 127.0.0.1 localhost`. Never commit certificates or keys.
5. Run `pnpm db:migrate`, then `pnpm dev`. Open https://127.0.0.1:5173. APP_ORIGIN must match this address. An origin mismatch or missing TLS material stops local web startup. Browser tests use the same certificate on port 5183 with isolated settings. Stop development servers before verification. API startup never runs migrations. For later starts skip role creation. Stop both apps with Ctrl+C and run `pnpm infra:down` to retain the volume.

Public GET probes at `/api/health/live` and `/api/health/ready` indicate process liveness and database connectivity. Readiness returns 503 on failure or a two-second acquisition and query timeout. It does not check the schema. Only the internal loopback hop from Vite to the API uses HTTP.

### Local HTTPS and origin checks

The [development plugin](apps/web/local-https.ts) requires the exact HTTPS loopback origin, with an optional trailing slash. Check for an exported APP_ORIGIN if editing the root .env file has no effect. Switching to localhost, HTTP or a different port without a matching server configuration stops startup. Vite keeps the selected port and fails on a bind conflict.

If TLS setup fails, check that the ignored certificate and key exist, match, cover 127.0.0.1 and are within the certificate validity period. Reissue the pair with the mkcert command above when necessary. Chromium must trust the issuing authority. Never disable certificate checks or publish the key. Storybook and production builds do not need the development certificate.

The [configuration tests](apps/web/test/integration/local-https.test.ts) inject missing or unusable material without changing local files. The [browser suite](apps/api/test/e2e/browser.test.mjs) sets its own APP_ORIGIN before API startup, provisioning and Vite startup. Keep ports 3000 and 5183 free. The suite uses a disposable database and the trusted local certificate. The development proxy case runs against Vite source modules. The other browser journeys serve `apps/web/dist` through Vite preview on the same trusted origin. Rebuild before standalone browser runs to include current changes.

## Account storage

Use the owner-only `pnpm db:migrate` command above for both new installations and upgrades from the audit schema. Repeat it to check idempotence. Migrations 0002 and 0003 add accounts, the permanent bootstrap marker, activation token history and rate counters. Runtime startup never applies migrations. The runtime login can read and insert the marker but cannot change or remove it. Only email, activation state, initial password hash, activation time and version are updatable on accounts. Token lifecycle updates and cleanup are separate from audit retention.

Rehearse with `pnpm exec vitest run apps/api/test/integration` after building the contracts and API. The suite creates disposable PostgreSQL instances, checks startup before migration, upgrades the audit baseline and repeats migration. Never point fixtures at development data.

For rollback, stop issuance, activation and the scheduler, reconcile pending operations, then restore the preceding application and configuration. Leave the additive schema, audit history and bootstrap marker intact. Invalidate outstanding links before reopening a restored database. Never erase the marker to repeat provisioning.

## First administrator

Set APP_ORIGIN to the exact trusted HTTPS browser origin before issuance. Use a protected host or SSH account, the runtime environment only and a private interactive terminal with session recording disabled. Restrict command and server configuration access to authorized operators. The shared runtime role cannot distinguish operators from the API. Audit attributes commands to CLI without personal identity. Never use redirected streams or pass account details as arguments.

Run `pnpm admin:create` once. Enter synthetic names and email and explicitly confirm. Deliver the displayed link once over a trusted channel. It expires in 24 hours. Loopback links work on the development host only. Before activation, use `pnpm admin:reissue` with the current email for a lost link or `pnpm admin:correct-email` to replace an incorrect address. Correction immediately revokes the live link. If the last issuance was less than one minute ago, wait the displayed time and reissue with the new address. Never repeat a command automatically after an uncertain result. Verify the current account and audit state first. No bootstrap command remains available after activation.

## Activation policy

### Recipient journey

1. Open the original link in a trusted browser on the development host. The page removes the fragment before contacting the API. Reloading the cleaned address requires reopening the original link. Never copy a link or password into a bug report.
2. After validation, press Tab to reach “Новый пароль”. Type, paste or use a password manager. The strength estimate is local and advisory. Tab moves to “Установить пароль” and Shift+Tab returns to the field. Press Enter in the field or Space on the button to submit once.
3. If the password is rejected, focus returns to the field. Read the associated guidance and edit the existing value. A confirmed activation replaces the form with “Учётная запись активирована”. Close the page. Activation does not sign you in.

| What the page reports | What to do |
| --- | --- |
| Too many attempts | Wait for the retry button to become available. Start the check manually. |
| Expired browser protection | Choose “Обновить защиту”. Enter a password again only after the link passes validation. |
| Untrusted application address | Stop and contact the administrator. Renewing browser protection cannot fix an origin mismatch. |
| Invalid link before submission | Request a replacement from the administrator. |
| Unconfirmed submission | Choose “Проверить состояние ссылки”. If the check fails, retry it manually. If the link no longer works, ask the administrator to check access before requesting a replacement. |

### Server policy

The server checks link eligibility before password policy. Accept 15–128 Unicode code points including spaces with no trimming. The offline common and compromised password list comes from @zxcvbn-ts/language-common 4.2.0 (MIT package, passwords-common derived from Mark Burnett's public-domain release per package NOTICE.md). This limited dictionary cannot identify every compromise. No password is sent to a third party. Argon2id uses 19 MiB, two iterations, parallelism one and fresh 16-byte salts. Ten sequential hashes of synthetic random UUIDs took 107 ms total on the development host on 2026-12-19. This is a local observation only.

Preliminary checks leave the account pending. Redemption consumes the live token and sets ACTIVE in one transaction. Validation failures do not consume the link. If the final reply is lost, clear the password and manually check again. A still-valid link allows another submission. Invalidity alone cannot confirm success. Never automatically replay the password.

## Public activation requests

The static page requests GET /api/security/csrf with no activation secret. Both POST /api/accounts/activation/validate and POST /api/accounts/activate require the exact Origin, anonymous cookie and signed X-CSRF-Token. Proof expires after 15 minutes. Renew it manually without replaying passwords. Only confirmation of HTTP 204 establishes activation. See the shared OpenAPI document in packages/contracts.

The API uses the socket peer and ignores forwarded IPs. Vite development requests share the loopback allowance. Configure a trusted proxy policy before external deployment. Each HMAC address key admits up to 60 validation and 20 activation requests in separate rolling 60-second windows. On 429 respect Retry-After. Every refusal incurs an audit write. Startup and 15-minute API cleanup remove inactive counters and token rows 24 hours after the earliest use, revocation or expiry. Failures are retried next pass. CLI never schedules cleanup.

## Backend modules

Follow [ADR 0008](docs/decisions/0008-backend-module-architecture.md). [AppModule](apps/api/src/app.module.ts) composes database infrastructure, health and audit. Use direct relative imports inside each feature and its public alias from other features. Run `pnpm lint` to check boundaries. The [ESLint tests](scripts/api-boundaries.test.mjs) exercise allowed and forbidden imports.

Run `pnpm --filter @rooms/api typecheck` to check TypeScript including colocated unit specs. The API build excludes specs and rewrites aliases in JavaScript and declarations with tsc-alias. Keep TypeScript and Vitest mappings aligned. Run `pnpm exec vitest run apps/api/src` for unit tests. Run `pnpm exec vitest run apps/api/test` after building for isolated integration and browser tests with Docker and Chromium. Tests use [synthetic fixtures](apps/api/test/fixtures).

## Internal audit writer

See the [audit trail specification](openspec/specs/audit-trail/spec.md) and [Change 03 evidence](docs/verification/establish-audit-trail.md).

Import the [public API](apps/api/src/modules/audit/index.ts) through `@modules/audit`. Register trusted server-defined policies through `AuditModule.register` and inject `AuditWriter`. The accounts composition registers bootstrap and activation actions in both contexts. Each action defines its object type, a Zod object of permitted scalar fields, optional reason codes and its administrative or generated text policy. Never derive a policy from request fields. Omit credentials, request identifiers, meeting content and personal data from these schemas. See the [synthetic policies](apps/api/test/fixtures/audit.ts).

Call `run(actor, primary, related, work)` with verified actor metadata, preallocated UUIDs and complete approved snapshots. Use explicit nulls for cleared fields. Only pass trusted generated text through generatedText. Keep the internal comment out of notifications. The value checks catch recognizable patterns only. Validate business input and extend the checks as link formats evolve.

The writer stages events first. Within work use only the supplied query handle for transactional writes, check versions and affected rows, and throw Denied from the same module for refusals. Never issue transaction control in work. Send notifications only after confirmed commit. Map errors to safe responses without logging original exceptions. A failed independent attempt emits a fixed diagnostic and increments auditLossCount for this process. A lost commit response requires reconciliation before retry. The writer provides no automatic retry, public endpoint or protection against privileged database operators. Feature integrations follow in later changes.

Use `recordAttempt(actor, target, outcome, reason?)` for pre-transaction refusals and failures only. For example, an anonymous rejected link check targets ACTIVATION_TOKEN_VALIDATION with no object ID if unknown. Only allowlisted denial reasons survive. Do not record an error twice if run already handled it.

When related events depend on current state, pass an async planner as the third argument of run. Lock and recheck rows with its supplied query handle. Return only related changes and leave writes to work on that same transaction. For example, a confirmed correction during cooldown with a live link records correction and revocation with separate event IDs under one operation UUID. Omit email, link and credential material.

## GRID catalog

With the same Node and pnpm versions, run `pnpm install --frozen-lockfile` and `pnpm storybook`. Open http://127.0.0.1:6006. Run `pnpm storybook:build` to generate apps/web/storybook-static. Neither command needs Docker, an environment file or the API.

Run `pnpm storybook:test` after the static build and Chromium installation. The same browser checks run in `pnpm verify` and GitHub Actions. Linux also requires exact PNG matches against [20 approved views](apps/web/baselines) at 360 and 1440 px with packaged fonts. A mismatch saves the actual image in `test-results/grid` and fails the gate. Windows runs the interaction, layout and accessibility checks only for the catalog.

The [shared browser checks](apps/web/test/browser/grid.mjs) cover clipping, overlap, Cyrillic glyphs and axe-core violations. The [HTTPS journeys](apps/api/test/e2e/browser.test.mjs) exercise the root, form, password error, confirmation and cleaned reload at 360, 768, 1024 and 1440 CSS pixels with packaged and blocked fonts. They check keyboard focus and submission without saving activation screenshots. Only the public catalog uses PNG comparisons.

For a new visual review, run `node apps/web/catalog.mjs --capture` on Linux with the matching Playwright Chromium version. This separate command writes candidates to `test-results/grid` without comparing or replacing approved images. Review differences with the Product Owner before updating references. See [Change 02 evidence](docs/verification/establish-grid-foundations.md).

## Browser routing

Follow [ADR 0009](docs/decisions/0009-frontend-module-architecture.md). Use `@app` for application composition, `@features/<name>` for a feature's public exports and direct imports such as `@shared/ui/field` for GRID controls. Keep [TypeScript paths](apps/web/tsconfig.json) aligned with the [aliases](apps/web/web-aliases.ts) used by Vite, Storybook and Vitest. Workspace contracts retain the name `@rooms/contracts`.

The [web/boundaries rule](scripts/web-boundaries.mjs) runs in `pnpm lint`. Dependencies flow from app to routes to features to shared. Use relative imports inside each feature and compose separate features in routes or app. The rule checks static module paths, including literal dynamic imports and re-exports. Run `pnpm exec vitest run scripts/web-boundaries.test.mjs` for the [rule cases](scripts/web-boundaries.test.mjs).

The web app uses TanStack file routes under apps/web/src/routes. Startup removes the activation fragment before importing the router. Only / loads readiness and /activate loads the activation component on demand. Vite generates the ignored src/routeTree.gen.ts file during development and builds. The web typecheck runs generation before TypeScript. To regenerate only the route tree from the repository root, run `pnpm --filter @rooms/web exec tsr generate`. Keep generated files out of source control.

## Browser HTTP client

The [health query](apps/web/src/features/health/api/health.queries.ts) checks readiness once per root page visit. It cancels the probe on exit and disables retries, focus refresh and reconnect refresh. A valid 503 reports an unavailable service. Invalid responses and network errors show the same safe message. Returning to the root starts a fresh probe.

The [Fetch wrapper](apps/web/src/shared/api/http-client.ts) makes one same-origin request with a ten-second deadline, cancellation and no redirects. [Activation API functions](apps/web/src/features/activation/api/activation.api.ts) select Zod schemas by endpoint and status. Only a confirmed empty 204 completes activation. After an uncertain submission, a manual status check obtains fresh CSRF proof and validates the link without sending the password. Keep these operations outside the Query cache.

The [activation hook](apps/web/src/features/activation/model/use-activation.ts) owns the link and proof in memory. The [reducer](apps/web/src/features/activation/model/activation.reducer.ts) tracks the outcome across manual checks. The [GRID password form](apps/web/src/features/activation/ui/password-form.tsx) keeps the password in the input and clears it on exit. TanStack Form manages submission, validation, field errors and the advisory rating. Keeping the exact input out of form state prevents it from entering development snapshots.

## Frontend test layout

| Scope | Location | Coverage |
| --- | --- | --- |
| Units and components | [apps/web/src](apps/web/src) | Colocated *.test.ts and *.test.tsx cover API parsing, reducers, forms and GRID controls. |
| Route integration | [routes.test.tsx](apps/web/test/integration/routes.test.tsx) | Each case uses the generated route tree, a fresh memory history and QueryClient, real feature code and synthetic Fetch responses. |
| Architecture | [architecture.test.ts](apps/web/test/integration/architecture.test.ts) and [web-boundaries.test.mjs](scripts/web-boundaries.test.mjs) | Compare TypeScript and runtime aliases, exercise production exclusions and lint sample imports through the project ESLint config. |
| Browser journeys | [browser.test.mjs](apps/api/test/e2e/browser.test.mjs) | Chromium exercises the trusted HTTPS origin, API and isolated PostgreSQL together. |
| Catalog | [apps/web/src/catalog](apps/web/src/catalog) | Storybook, accessibility checks and approved GRID baselines run separately from the application. |

From the workspace root, run `pnpm lint`, `pnpm typecheck` and `pnpm build` first. They enforce imports, generate the route tree, typecheck web tests and build contracts and applications. Vite checks every emitted JavaScript chunk, including lazy routes, with the [production module guard](apps/web/production-isolation.ts). The build fails if test or catalog modules reach those chunks.

Run `pnpm exec vitest run apps/web/src apps/web/test scripts/web-boundaries.test.mjs` for frontend and boundary cases without Docker. Run `pnpm exec vitest run apps/api/test/e2e/browser.test.mjs` with the browser and database prerequisites for the full journeys. Use the Storybook commands above for the separate catalog.

### Isolated administrator handoff

After building, start Docker and keep ports 3000 and 5183 free. Use the [trusted local certificate](#local-https-and-origin-checks). Run the browser file once, without recording, tracing or concurrent report writers. To isolate the two CLI cases use `pnpm exec vitest run apps/api/test/e2e/browser.test.mjs -t "redirected CLI|synthetic CLI"`. Do not issue a link against the development database for this test.

The positive case passes synthetic prompt answers to the production command handler and Nest CLI context in memory. It uses Chromium, Vite HTTPS, the real API and a disposable PostgreSQL instance. The negative case starts the compiled CLI with redirected streams. A successful interactive OS terminal session is outside this automated check.

The [evidence fixture](apps/api/test/fixtures/activation-evidence.mjs) checks the pending, active and replayed records and their audit groups. The journey checks response headers, browser storage and diagnostic markers. It compares file metadata in test-results, playwright-report, coverage and debug.log during the test. This cannot cover external recorders or reporter output written after the test exits. Share only the command, revision, outcome and sanitized failure stage. Keep raw logs, URLs and credentials private.

## Verification

Install Chromium with `pnpm exec playwright install chromium --only-shell`. Run `pnpm verify` for fresh lint, type checking, builds, Vitest, contract comparison, isolated PostgreSQL and Chromium tests. Stop development servers first to free ports 3000 and 5183. Tests use Docker and the pnpm store populated during installation. Run `pnpm lint`, `pnpm typecheck`, `pnpm build` and then `pnpm test` for individual checks. Tests use compiled API and contracts.

GitHub Actions runs frozen installation, verification, strict OpenSpec validation, Gitleaks and `pnpm audit --audit-level high` on pull requests and master pushes. Secret findings, high or critical vulnerabilities and scanner errors fail CI. Review lower severities separately.

### Full local review on Windows

Use the [Windows tool setup](#windows-x64-setup), trusted local certificate, Chromium and Docker Desktop with Linux containers. From the repository root run `pnpm.cmd run verify:full`. Allow registry access for the audit, dependencies and container images. Avoid edits and parallel verification runs until the summary appears.

The [local runner](scripts/verify-full.mjs) performs a frozen installation, validates the active bootstrap change and the complete OpenSpec inventory in strict mode, runs Gitleaks v8.24.2 on Git history and a temporary copy of tracked and non-ignored untracked files, runs the high-severity dependency audit and invokes `pnpm verify`. The latter runs ESLint against both application boundaries and Vitest against their positive and negative import cases. The temporary source copy is removed after scanning. Both Gitleaks containers use redaction and disabled networking.

After host verification, a disposable Playwright 1.66.0 Noble container uses Linux dependencies from the frozen lockfile to test the host-built catalog. The catalog and approved PNGs are read-only. Expect 80 catalog cases and `GRID approved PNG matches: 20`. Only mismatches write images under `test-results/grid`. On Linux the normal catalog gate already performs this comparison.

Each run writes a new ignored `test-results/verification-<timestamp>.json` with the revision, source digest, times, commands and exit statuses. The runner fails on a failed or skipped gate or changed source. Keep raw test and scanner output private. Record lower-severity findings and any failed substep of `pnpm verify` separately. A local pass does not establish hosted CI status.

## Project map

- [Change 04 scenario evidence and review](docs/verification/bootstrap-admin-account.md)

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
