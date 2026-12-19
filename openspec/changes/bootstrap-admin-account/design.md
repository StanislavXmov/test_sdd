# Design

## Context

See [proposal](proposal.md) and [Explore](../../../docs/experiment.md#2026-12-19--change-04-explore). At master 677ef27 the API composes global database access, health and a non-global audit module with empty default policies. AuditWriter stages success events before work. Vite proxies /api to loopback and smoke.mjs selects a dynamic port. There are no account tables, credential routes or session services.

## Goals / Non-Goals

Keep one writer for each transaction, an explicit host trust boundary and a single browser origin. Share business rules across entry points while keeping terminal IO, scheduled work and HTTP startup separate. Preserve the existing audit API, root health view, catalog and explicit migrations. Scope ends at confirmed initial activation. Do not prebuild authentication, recovery, a proxy platform or a generic event system.

## Decisions

Numbers below map each Explore decision to a [specification](specs/) and task group. F1–F8 trace the [approved frontend revision](../../../docs/experiment.md#change-04-frontend-architecture-approval).

### Host operations and identity

[Bootstrap](specs/admin-bootstrap/spec.md) · 04.1, 04.2, 04.3, 04.4, 04.7, 04.26, 04.29 · tasks 1, 3.

Use pnpm aliases to dispatch fixed subcommands to cli.ts. The operator controls the host via OS/SSH permissions on execution and server settings. Use rooms_runtime, never migration credentials. A second shared secret would add rotation without isolating an operator who can read server configuration. A separate DB role would isolate privileges better but was deferred. CLI attribution stops at CLI. Normal application reauthentication cannot precede creation of the first password.

Check terminal streams, warn against recording, prompt privately where appropriate and default confirmation to no. Bind confirmation to the account UUID, normalized email and version observed before the prompt. Never hold a transaction during input. Normalize with trim and lowercase before lookup or persistence, with a unique normalized email and database checks against noncanonical writes. Reject empty names, invalid addresses and unchanged corrections. Avoid provider-specific address merging. A dedicated correction command makes invalidation explicit. Never reveal a previous secret. Print a new URL directly to the trusted terminal after confirmed commit only. If output fails, reconcile state and reissue explicitly after cooldown.

### Composition and ownership

[Bootstrap](specs/admin-bootstrap/spec.md) · 04.13, 04.14 · tasks 2–4. Follow [ADR 0001](../../../docs/decisions/0001-application.md) and [ADR 0008](../../../docs/decisions/0008-backend-module-architecture.md).

Use Nest createApplicationContext(CliModule) and close it in finally. Keep main.ts for HTTP. Compose DatabaseModule once per context. Import the configured AuditModule explicitly into AccountsModule using the same registration as the root, with one policy map per context. Sibling imports alone cannot inject AuditWriter. Preserve existing tests that supply pools and policies, including ownership on shutdown. Export only required entry points through feature index.ts and matching provider exports.

Keep BootstrapAdminService, ActivationService, account SQL and pure token/password helpers in modules/accounts. Register activation HTTP and scheduling adapters only for API composition. Use relative imports internally and @modules/audit and infrastructure aliases across boundaries. Splitting activation into its own feature would distribute one consistency boundary. Starting AppModule for CLI would run unrelated services. Place reusable counters in infrastructure/rate-limit with limits owned by accounts.

### Storage, concurrency and audit staging

[Bootstrap](specs/admin-bootstrap/spec.md) and [activation](specs/account-activation/spec.md) · 04.5, 04.6, 04.15, 04.16, 04.27 · tasks 1–4. Apply [ADR 0006](../../../docs/decisions/0006-concurrency.md).

| Relation in rooms | Constraints and ownership |
| --- | --- |
| accounts | UUID key, names, unique email, ADMIN role, creation time, positive version, CHECK for PENDING_ACTIVATION with null hash/time or ACTIVE with both set. Preserve activated_at. |
| admin_bootstrap | Singleton primary key constrained to 1, restrictive account FK and creation time. Runtime SELECT and INSERT only. |
| account_tokens | UUID key and account FK, ACTIVATION purpose, unique 32-byte digest, issued_at, expires_at, nullable used_at and revoked_at. Partial unique account index where both terminal fields are null. Index issuance history by account and time. |
| rate_limit_counters | Composite key of scope and HMAC digest with a bounded array of admitted timestamps. Separate storage from audit. |

Use explicit reviewed SQL migrations and the existing Drizzle journal. Preallocate UUIDs. Check both administrator presence and marker before inserting the account, reference and token on the writer's query handle. A permanent reference outlives role changes. Email uniqueness alone allows competing addresses. Translate only expected uniqueness conflicts to Denied inside work, preserving rollback. Enforce affected-row counts.

For maintenance, a precomputed event list can become stale while waiting for locks. The owner selected D1 option A. Allow run to receive a transaction-scoped related-event planner in place of a fixed related list. Preserve the existing fixed-list path. Resolve the primary target before starting and use the same restricted query handle for planning and work. The accounts planner locks the account first and token second, rechecks reference, version, status and token identity, then samples PostgreSQL wall time once. A stale confirmation raises Denied. Derive related events and business writes from the same locked decision. Stage events before business writes. This avoids an extra refusal when only the cooldown or expiry boundary passes. Audit owns transaction control and has no account rules.

Keep expiration distinct from live revocation. Close an outstanding expired row before replacement. Never reset issuance time on revocation. Increment version on maintenance and activation. Conditional writes and constrained uniqueness settle races across processes.

Generate 32 random bytes, encode as unpadded base64url and store SHA-256 of the bytes. Reject noncanonical encodings. Bind purpose and pending account. Expiry is exclusive at 24 hours. An expired token cannot regain validity through reissue or cleanup. Validate password and hash outside locks after a cheap eligibility check. Recheck under lock at consumption. Roll back hash, timestamp, version, token and events together. Avoid automatic retries on ambiguous COMMIT. Reconcile through explicit operator inspection or manual link validation.

### Audit interface and privacy

[Audit](specs/audit-trail/spec.md) · 04.19, 04.20, 04.21, 04.25 · tasks 2–5.

Keep run for business writes. Expose recordAttempt for DENIED or FAILURE with a typed target, actor and optional registered reason. Share bounded independent insertion, validation, UUID generation, two-second deadline, safe diagnostics and loss accounting. Avoid a flag that disables mandatory success events. Never double-record an error already handled by run. Use the original operation UUID for failures within run. Record pre-transaction refusals separately, without inventing target IDs.

Register the actions in the audit delta. Use creation, correction, issuance (reissue) or activation as primary with actual related token transitions. Use known row IDs and allowed status/role fields only. An email-only edit has no snapshots. Never reuse arbitrary operator text as audit data. A confirmed rollback emits one primary attempt. Unknown commit outcomes keep existing ambiguity handling. Preliminary validation is read-only except for rate and refusal bookkeeping. Do not log request bodies, secrets, cookies, raw URLs, IP keys or personal fields. Cover fragment and labeled-secret variants in redaction tests.

### Browser and API boundary

[Activation](specs/account-activation/spec.md) and [workspace](specs/application-workspace/spec.md) · 04.8, 04.9, 04.10, 04.11, 04.12, 04.28 · tasks 4, 6. Follow [ADR 0002](../../../docs/decisions/0002-access.md), [ADR 0003](../../../docs/decisions/0003-browser.md) and [ADR 0005](../../../docs/decisions/0005-security.md).

Validate server-only APP_ORIGIN as an HTTPS origin with no userinfo, query, fragment or extra path. Build links from this setting alone. Use mkcert for a trusted local Vite certificate covering 127.0.0.1. Load TLS settings only for application serving. Retain the loopback proxy and isolate local keys from Git, builds and logs. Provide ephemeral trust in isolated CI, align the browser test origin and port with the API and preserve health checks without bypassing certificate errors. A reverse proxy remains a deployment decision.

For local application serving, compare the configured origin with the effective HTTPS scheme, host and port before serving traffic. Fail safely on mismatch without rewriting APP_ORIGIN. Keep the port strict. For isolated tests, select an available port before startup and pass matching settings to Vite and the API instead of discovering a random port after listening. A bind conflict fails the run without silently changing ports. This local check does not apply to Storybook or a production proxy's internal address.

Read the fragment once before rendering, remove it with history.replaceState and pass the activation token in memory only. Use no-store and no-referrer, strict shared Zod JSON contracts and OpenAPI checks.

### Frontend module architecture

[ADR 0009](../../../docs/decisions/0009-frontend-module-architecture.md) · F1–F8 · [tasks 6A.1–6A.7 and 6.1–6.4](tasks.md). Preserve the [activation](specs/account-activation/spec.md) and [workspace](specs/application-workspace/spec.md) scenarios.

1. **Startup and routing (F1–F2).** Extract and clear the activation fragment before creating router history, initializing the router or making API requests. Keep the token out of route parameters, loader data and navigation state. Compose one QueryClient and the router under apps/web/src/app. Generate file routes for / and /activate. Keep the activation feature lazy and independent of readiness.
2. **Boundaries (F7).** Move GRID controls to shared/ui and update catalog imports together. Preserve the approved baselines. Align @app, @features and @shared across tools. Enforce the dependency direction and public exports from ADR 0009. Keep generated route wiring separate from feature code.
3. **Transport and readiness (F3–F4).** Introduce shared/api for typed same-origin Fetch, cancellation and safe errors. Feature APIs select shared Zod schemas by status and handle empty 204 responses explicitly. Move readiness from main.tsx into features/health using Query. Keep CSRF, validation and redemption outside Query. Automatic retries or reconnects could replay credentials or consume rate allowances.
4. **Activation (F5–F6).** Split activation.tsx into features/activation/api, model and ui. A hook coordinates a single initial check, manual recovery and cancellation. A pure reducer tracks workflow transitions, including uncertainty across failed status checks. Keep token and proof in volatile memory and the password in TanStack Form. Clear secrets on exit and ignore late completions. Preserve server policy precedence and the recovery rules in D3. A lost final response clears the password and proof before a manual check obtains fresh proof.
5. **Migration evidence (F8).** Exercise the reducer and form separately, then test route composition and transport with isolated clients. Retain the real HTTPS browser journeys in apps/api/test/e2e. Verify clean route generation, independent Storybook startup and production isolation. See [testing](../../../docs/exploration/testing.md).

### D2 · Pre-session request protection

The owner selected option A. Keep HTML static. Before preliminary validation, fetch public GET /api/security/csrf from the same origin without an activation token. This adds one round trip but protects both POST routes uniformly. Issuing proof during validation would leave that first POST without token verification.

Keep the mechanism in infrastructure/csrf and register it only in the HTTP composition. Return a signed CSRF token in a no-store JSON response, bound to a random anonymous browser identifier held in a Secure, HttpOnly, SameSite=Strict, host-only cookie with Path=/ and no Domain. Reuse an existing valid context across tabs. Use a dedicated server signing secret shared by API instances. The cookie conveys no account identity or access rights. Disable cross-origin reads and keep all proof material out of URLs, logs, audit and persistent application storage.

Keep the response token in memory and send X-CSRF-Token only to the same-origin validation and activation POST routes. Require exact APP_ORIGIN, cookie binding, valid signature and unexpired proof before account work. A same-origin GET can omit Origin. Never require prior CSRF proof to obtain the initial proof. Reject proof at age 15 minutes. Offer manual renewal via GET without resending credentials. Renewal cannot consume or extend the 24-hour activation link.

### D3 · HTTP outcomes

The owner selected option A. Define strict Zod contracts in @rooms/contracts and check OpenAPI agreement. Errors contain only a machine-readable code. The web client maps codes to Russian messages. Status alone cannot distinguish invalid input from an invalid link. Server prose would couple localization to the API.

| Request or outcome | HTTP contract |
| --- | --- |
| GET /api/security/csrf | 200 with signed proof |
| POST /api/accounts/activation/validate | 200 valid without identity |
| POST /api/accounts/activate | 204 without a body on confirmed commit |
| Malformed request or unknown field | 400 INVALID_REQUEST |
| Invalid link on either POST | 400 INVALID_ACTIVATION_TOKEN |
| Missing or untrusted Origin on POST | 403 ORIGIN_REJECTED |
| Invalid or expired CSRF proof | 403 CSRF_INVALID |
| Password policy | 422 PASSWORD_TOO_SHORT, PASSWORD_TOO_LONG or PASSWORD_BLOCKED |
| Request limit | 429 RATE_LIMIT_EXCEEDED with Retry-After seconds |
| Temporary outage | 503 SERVICE_UNAVAILABLE |
| Unexpected error | 500 INTERNAL_ERROR |

CSRF refusal occurs before mutation. Offer proof refresh only for CSRF_INVALID. An Origin failure requires a trusted origin. A missing final response or server error that leaves commit uncertain follows 04.11. Never infer rollback from a 5xx status.

A generic invalid response covers replay, expiry, revocation and unknown tokens. Do not label uncertain commits as invalid. Use Russian GRID states for checking, entry, pending, wait, failure, uncertainty and confirmation. Keep a single initial request through rerenders. Manual recovery checks never resend passwords. After an ambiguous submission a valid check restores an empty form. An invalid check cannot prove activation. Show success only on a confirmed response. Clear secrets on exit.

Apply the [password baseline](../../../docs/exploration/security.md) on the server. Count code points without normalization or trimming. Use a licensed, versioned offline common and compromised password list, with no external lookups. Keep the local strength meter advisory. Benchmark Argon2id starting at 19 MiB, two iterations and parallelism one with random salts. Record settings, memory and latency before finalizing dependencies.

### Rate limits and cleanup

[Activation](specs/account-activation/spec.md) · 04.17, 04.18, 04.22, 04.23, 04.24 · tasks 1, 5.

Use separate HMAC-SHA-256 keys per normalized client address and scope derived with a shared server secret. Ignore untrusted forwarding headers. Keep Vite loopback-only for local use. Require an explicit trusted proxy policy before deployment. An in-memory counter resets on restart and fixed windows permit boundary bursts. Redis adds a service.

Use a short independent transaction to create or lock the key, sample database time after locking, drop ages of at least 60 seconds and append only admitted requests. Cap arrays at 60 or 20. Commit before audit, hashing or token lookup. Round remaining wait up to whole seconds. A downstream invalid token still uses a slot. If counting is unavailable, fail closed with safe temporary failure. Clear inactive buckets after the window with a guarded predicate. Key rotation resets active buckets and requires coordination.

Run idempotent cleanup through @nestjs/schedule at API startup and every 15 minutes. Select due tokens by the earliest non-null terminal time or expiry plus 24 hours. Recheck eligibility on deletion. Preserve audit and issuance cooldown. Avoid overlapping local runs and tolerate concurrent instances. Isolate errors from API availability. An external scheduler or pg_cron adds deployment requirements.

## Risks / Trade-offs

- Shared runtime role and terminal history → restrict host access and warn about capture. Database grants cannot distinguish CLI from API callers.
- Audit volume under throttling and shared office contention → measure writes, latency and rejected counts with synthetic traffic. Keep each required refusal.
- Staged audit events and changing eligibility → test clock boundaries and forced interleavings against PostgreSQL for both fixed and dynamic event lists.
- A lost response after commit → preserve uncertainty and exclude automatic retries. Sign-in remains deferred.

## Migration Plan

1. Prepare trusted local and CI certificates, origin, private rate key and offline password data. Use ephemeral test credentials. Verify locked Windows and Linux installation.
2. Run explicit owner migrations on fresh and upgraded synthetic databases. Verify grants, repeatability and unchanged audit history before starting the API.
3. Exercise CLI and browser flows against isolated data. Check health, catalog, secret scanning and [delivery gates](../../../docs/decisions/0004-delivery.md).
4. For rollback stop new issuance and activation, stop scheduling and restore previous binaries and configuration. Retain additive tables, marker and audit history. Reconcile pending links and invalidate outstanding secrets before reopening after a restore per [ADR 0007](../../../docs/decisions/0007-recovery.md). Never clear the marker to retry creation.
