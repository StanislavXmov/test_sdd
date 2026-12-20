# Tasks

Apply is in progress. Follow [design](design.md), [ADR 0008](../../../docs/decisions/0008-backend-module-architecture.md) and [ADR 0009](../../../docs/decisions/0009-frontend-module-architecture.md). Use synthetic data, colocated unit tests and isolated integration and E2E fixtures.

## 1. Storage and contracts

- [x] 1.1 Add explicit account, bootstrap and token migrations and journal entries. Test fresh, upgraded and repeated migration, status and hash constraints, normalized uniqueness, singleton grants, token uniqueness and preserved audit rows in PostgreSQL.
- [x] 1.2 Add the rate counter migration with scoped key and bounded timestamps. Verify runtime privileges and invalid scope and capacity checks in integration tests.
- [x] 1.3 Define all three routes’ strict Zod contracts in @rooms/contracts and their matching OpenAPI definitions and examples here. Run isolated schema tests for D3 success and error cases, empty 204, Retry-After, unknown-field rejection and exclusion of diagnostics.
- [x] 1.4 Document migration, role grants and rollback in README. Rehearse the commands on a synthetic database and confirm runtime startup performs no migrations.

## 2. Audit and NestJS composition

- [x] 2.1 Add the independent attempt interface in [audit-trail](specs/audit-trail/spec.md). Unit test outcome restrictions, unknown policy, reason filtering, diagnostics, timeout and single loss counting.
- [x] 2.2 Support related events decided under lock while preserving fixed-list execution. Test shared transaction identity, planning denial, success staging, partial rollback, ambiguous commit and existing audit regressions.
- [x] 2.3 Register account policies and compose API and CLI contexts with explicit audit imports. Check provider resolution, pool ownership, public aliases, lint boundaries and unchanged health behavior.
- [x] 2.4 Update internal writer documentation. Verify synthetic examples show distinct event IDs, shared operation IDs and no excluded fields or secrets.

## 3. Interactive provisioning

- [x] 3.1 Implement [bootstrap](specs/admin-bootstrap/spec.md) input normalization, strict origin validation and fragment generation. Test invalid origins, normalized duplicates, digest-only storage and URL redaction.
- [x] 3.2 Implement atomic first creation with repository checks. Race separate database connections with identical and distinct emails and assert one marker, account, token and matching audit group.
- [x] 3.3 Implement reissue and correction with locked version checks. Verify wrong targets, stale confirmations, expiration, cooldown at 59 and 60 seconds, concurrent changes and precise conditional audit events. Test identical and case- or whitespace-only email corrections for rejection with no version change, revocation or issuance.
- [x] 3.4 Wire three pnpm commands to one terminal adapter. Test confirmation, cancellation, redirected streams, no HTTP listener, shutdown, lost commit and output failure without secret replay.
- [x] 3.5 Document host permissions, runtime configuration, trusted delivery and recovery in README. Exercise all three commands with a synthetic terminal and check captured logs for leakage.

## 4. Activation service

- [x] 4.1 Add the [activation](specs/account-activation/spec.md) password policy and local blocklist. Document provenance and license, test Unicode boundaries, whitespace, rejection feedback and independent salts, and record Argon2id benchmark parameters and results.
- [x] 4.2 Implement preliminary validation. Test purpose, expiry, replay, revocation, generic errors, read-only success and independent audit outcomes with known and unknown targets.
- [x] 4.3 Implement atomic redemption. Race submissions against each other, correction and reissue. Verify expiry during hashing, one winning password, version and timestamp, token consumption and rollback of all writes on audit failure. For an invalid link paired with a policy-rejected password, assert 400 INVALID_ACTIVATION_TOKEN, no password policy or hash calls and unchanged account and token state.
- [x] 4.4 Document the activation state transitions and recovery cases alongside API contracts. Compare documented results against service tests for lost responses and invalid links.

## 5. Public API limits and scheduled cleanup

- [x] 5.1 Implement HMAC address keys and exact sliding windows in infrastructure. Test concurrent instances, restarts, scope independence, shared IPs, spoofed forwarding headers, inactivity cleanup and exact 60-second expiration.
- [x] 5.2 Implement GET /api/security/csrf using the contract from 1.3. Document signing key setup and test anonymous cookie flags, no-store, same-origin access, context reuse, refresh and absence of secrets in logs. Test proof immediately before and at 15 minutes and verify renewal never extends link validity.
- [x] 5.3 Implement and register ActivationController for POST /api/accounts/activation/validate and POST /api/accounts/activate using the contracts from 1.3. Enforce strict JSON, exact Origin and signed cookie-bound CSRF checks. Run HTTP integration tests for success, missing, cross-browser, tampered and expired proof, safe errors, no login session and no HTTP provisioning routes. Allowlist ORIGIN_REJECTED and CSRF_INVALID for both actions. Test one anonymous denial per refusal before lookup, excluded data and unchanged 403 responses during audit loss.
- [x] 5.4 Enforce limits before token and password work. Verify Retry-After rounding, unchanged cooldown on repeated rejection, per-request DENIED events, absent identifiers and preserved 429 on audit loss. Exercise all three routes over HTTP and compare actual statuses, headers and bodies with the Zod and OpenAPI contracts from 1.3. Cover all D3 outcomes including empty 204, Retry-After and safe errors.
- [x] 5.5 Register API-only startup and 15-minute cleanup. Test retention boundaries, late closure, idempotency, concurrent passes, safe failure and retry, CLI isolation and retained audit rows.
- [x] 5.6 Document key configuration, proxy assumptions, limits and cleanup. Exercise the documented settings and record synthetic throttling latency, write volume and limitations without claiming production capacity.

## 6A. Frontend module architecture

- [x] 6A.1 Add TanStack Router, Query, Form and Vite route generation. Update the lockfile. Compose providers and file routes for / and /activate. Verify clean-checkout typechecking, fragment removal before router initialization and independent Storybook startup.
- [x] 6A.2 Organize app, routes, features and shared. Align @app, @features and @shared in TypeScript, Vite, Vitest and Storybook. Move GRID controls and update catalog and test imports. Preserve @rooms/contracts and approved baselines.
- [x] 6A.3 Enforce ADR 0009 boundaries in ESLint. Test allowed public and internal imports and reject reverse dependencies, cross-feature imports and private access through aliases, relative paths and re-exports.
- [x] 6A.4 Build the typed same-origin Fetch wrapper and CSRF helper. Test status-specific Zod parsing, empty 204, Retry-After, malformed responses, timeout, cancellation, safe errors and absence of automatic retries.
- [x] 6A.5 Move readiness into the health feature using TanStack Query. Test ready and unavailable states with isolated clients and ensure /activate never triggers readiness.
- [x] 6A.6 Split activation.tsx into feature API, hook, reducer, messages and GRID UI with TanStack Form. Test structural checks, transitions, secret cleanup and late responses. Keep sensitive operations outside Query and verify that neither cache contains credentials.
- [x] 6A.7 Colocate unit and component tests and add isolated route and feature integration coverage under apps/web/test. Retain apps/api/test/e2e browser journeys. Verify alias resolution, boundary enforcement and exclusion of tests and stories from production output. Document the frontend test layout.

## 6. HTTPS and activation experience

- [x] 6.1 Configure [workspace HTTPS](specs/application-workspace/spec.md) for Vite and isolated browser runs. Document mkcert setup, ignored key paths and APP_ORIGIN. Test trusted proxy readiness, invalid certificates, origin mismatch and independent catalog startup. Verify a mismatched local scheme, host or port stops startup before serving traffic without overriding APP_ORIGIN. Set a matching isolated test origin before launching Vite and the API.
- [ ] 6.2 Apply vercel-react-best-practices to the Vite client and GRID form. Test fragment removal before requests, one initial check, CSRF integration, accessible Russian feedback, paste, password manager support and local strength indication. Check GET precedes validation, both POSTs carry the proof and manual renewal never replays credentials.
- [ ] 6.3 Implement manual retry, throttle wait, unknown outcome and confirmed success states. Browser-test lost responses before and after commit, reload, empty retries, no duplicate posts and no persistent secrets. Verify Russian code mappings, distinct 403 handling and uncertain 5xx outcomes.
- [ ] 6.4 Check keyboard navigation, responsive text and fallback fonts at GRID widths. Document the activation journey and verify the existing root, catalog and approved visual baselines remain intact.

## 7. Cross-feature verification

- [ ] 7.1 Run the complete synthetic terminal-to-HTTPS journey against isolated PostgreSQL. Inspect persisted state, audits, browser storage, headers, diagnostics and test artifacts for privacy and consistency.
- [ ] 7.2 Run frozen installation, pnpm verify, lint, type checks, builds, relevant test suites, boundary analysis, Gitleaks, dependency audit and strict OpenSpec validation. Record actual commands, revisions, results, skips and failures.
- [ ] 7.3 Deliver the [scenario evidence matrix](../../../docs/exploration/testing.md) with one row per delta scenario and affected regressions, test paths and names, commands, revisions and evidence links. Review security, concurrency, compatibility and maintenance risks with the owner before publication.

## Workflow follow-up

- Obtain separate authorization for implementation commit, push and draft PR. Verify CI before requesting archive approval.
- After explicit archive approval, synchronize specifications and validate all. Obtain separate approvals for archive commit and push. Recheck CI before authorized squash merge and master verification.
