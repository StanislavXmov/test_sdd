# Change 04 · Administrator bootstrap verification

**Owner review accepted · Browser changes pending verification.** The accepted baseline passed all eight gates. Direct assertions cover 73 delta scenarios and all 42 regressions. B11 and A03 retain schema limitations.

**Hosted verification failed.** [PR #4 on cd08907](https://github.com/StanislavXmov/test_sdd/actions/runs/50635769939/job/156244540474) failed during initial readiness and activation navigation. The [owner rerun after browser harness changes](../experiment.md#change-04-browser-fix-local-verification) passed all eight local gates. [CI on 865df78](https://github.com/StanislavXmov/test_sdd/actions/runs/50640094667/job/156258110213) then timed out waiting for the initial readiness response in three browser cases. The [Vite isolation changes](../experiment.md#change-04-vite-startup-isolation) passed local workspace verification. The separate Linux gate failed during module loading. The [catalog fix](../experiment.md#change-04-linux-catalog-import) passed the [full local rerun](../experiment.md#change-04-local-catalog-rerun), including all 20 Linux PNG comparisons. [CI on 1370e14](https://github.com/StanislavXmov/test_sdd/actions/runs/50646602833/job/156278510965) reported failed script requests before readiness in two cases. The [preview and development proxy split](../experiment.md#change-04-browser-serving-modes) passed the local browser suite. A separate [jsdom route test](../experiment.md#change-04-route-test-synchronization) failed. Full verification remains pending.

[Review findings](#review-findings) · [Run record](#run-record) · [Delta evidence](#delta-evidence) · [Regression evidence](#regression-evidence) · [Owner review](#owner-review)

| Scope | Requirements | Scenarios | Direct | Partial |
| --- | ---: | ---: | ---: | ---: |
| [Administrator bootstrap](#administrator-bootstrap) | 4 | 18 | 17 | 1 |
| [Activation](#activation) | 9 | 39 | 38 | 1 |
| [Trusted origin](#trusted-origin) | 1 | 5 | 5 | 0 |
| [Audit extensions](#audit-extensions) | 3 | 13 | 13 | 0 |
| **Change 04** | **17** | **75** | **73** | **2** |
| Changes 01–03 | 17 | 42 | 42 | 0 |

**Direct** means the material outcome has automated assertions, sometimes split across layers. **Partial** means the linked evidence exercises only part of the scenario. Each such row identifies the missing observation. No row lacks a reference. These are review judgments about assertion coverage, independent of the test runner's exit code. The run summary contains no per-test skip counts or line coverage.

## Working-tree follow-up

The [first remediation run](../experiment.md#change-04-remediation-rerun) exposed two failures. After the fixes, the [owner rerun](../experiment.md#change-04-local-verification-after-fixes) passed. The test clock overrides time functions only on dedicated sessions in disposable PostgreSQL databases. The peer test requires IPv4 and IPv6 loopback.

| Baseline rows | Reviewed evidence |
| --- | --- |
| B03, A03 | [HTTP cases](../../apps/api/test/integration/activation-http.test.mjs#L49) exercise three absent administrator routes and both activation endpoints with malformed, canonical unknown, expired, revoked and consumed tokens. The schema permits only ACTIVATION. |
| B07, B08, B11, B13 | [Operator refusals](../../apps/api/test/integration/bootstrap.test.mjs#L54), [unmarked administrator](../../apps/api/test/integration/bootstrap.test.mjs#L178) and [post-activation refusal](../../apps/api/test/integration/redemption.test.mjs#L62) cover blanks, normalized conflicts, unchanged links and both maintenance modes. |
| B14–B17, D05, D06 | [Timed replacement](../../apps/api/test/integration/bootstrap.test.mjs#L54) checks remaining seconds, old and new link eligibility, exact cooldown and event groups by persisted ID. |
| D08, R1 | [Rollback unit cases](../../apps/api/src/modules/audit/audit.attempt.spec.ts#L15) and [CLI denials](../../apps/api/test/integration/bootstrap.test.mjs#L54) distinguish candidate IDs from existing targets and retain operation identity. |
| A12, A14, A16, A21, D10–D12, R2 | [HTTP refusals](../../apps/api/test/integration/activation-http.test.mjs#L49) cover CSRF issuance failure, cookie binding, expiry, renewal, malformed JSON, origin, lookup failure and audit loss. Parser refusals record only the route action and anonymous denial. |
| B18, A27–A29 | [Lock queue](../../apps/api/test/integration/redemption.test.mjs#L62), [CLI output](../../apps/api/test/integration/redemption.test.mjs#L89), [expiry during contention](../../apps/api/test/integration/redemption.test.mjs#L130) and [both commit orders](../../apps/api/test/integration/redemption.test.mjs#L142) use independent sessions. |
| A02, A25 | [Expiry and salts](../../apps/api/test/integration/redemption.test.mjs#L105) compare one microsecond before expiry with equality and verify two persisted hashes. |
| A33–A36, D13 | [Two API instances](../../apps/api/test/integration/activation-http.test.mjs#L140) exercise 21 eligible inputs, independent peers, exact cutoff, unchanged counters, lookup and hashing counts, per-action audit and audit loss. [Counter cleanup](../../apps/api/test/integration/activation-http.test.mjs#L231) removes a stale row between conflict and lock acquisition. |
| A37, A38 | [Retention](../../apps/api/test/integration/activation-http.test.mjs#L265) compares survivor IDs before and at the cutoff with CLI isolation and concurrent API cleanup. |
| R04, R5 | [Startup](../../apps/api/test/integration/startup.test.mjs#L17) supplies valid origin and distinct keys in an isolated environment for each invalid database URL. |

## Review findings

### R1 · Audit identity on rollback

[AuditWriter](../../apps/api/src/modules/audit/audit.writer.ts) validates the full primary identity before removing an uncommitted ID from the attempt projection. The success projection retains the ID. [Unit cases](../../apps/api/src/modules/audit/audit.attempt.spec.ts) cover invalid input, operation correlation and known targets. See D08.

### R2 · CSRF error response

[CSRF issuance](../../apps/api/src/infrastructure/csrf/index.ts) maps unexpected errors to 500 INTERNAL_ERROR before setting a cookie. The HTTP test checks the strict response and no-store header. See A21.

### R3 · Concurrency and time

Independent sessions queue behind a controlled account row lock. PostgreSQL reports each waiter before release. Both maintenance orders, expiry during contention and two confirmed commands are covered. See B18 and A27–A29.

The [limiter](../../apps/api/src/infrastructure/rate-limit/index.ts) retries acquisition when cleanup deletes a conflicting stale row. The two-session test forces this interleaving. The 21-request burst establishes functional behavior only. No capacity or latency target is inferred.

### R4 · Security and compatibility

The positive journey uses the production command handler with synthetic terminal answers. The executable itself is checked with redirected streams. A live operator TTY, a third-party password manager and an OS clipboard were not exercised. The [browser checks](../../apps/api/test/e2e/browser.test.mjs) inspect selected console, URL, storage and report surfaces. They cannot establish privacy of external recording tools or post-run reports.

The [local setup](../../README.md#local-https-and-origin-checks) uses trusted loopback HTTPS. [Rate accounting](../../apps/api/src/modules/accounts/activation.controller.ts) uses the socket peer, so clients behind the same proxy share an allowance. Deployment requires an explicit proxy trust decision. The runtime role is shared and the CLI actor does not identify a human operator. The schema permits only ADMIN today. Recheck the permanent marker before introducing other roles. Keep authentication, reset and production proxy configuration outside this change.

### R5 · Maintenance and regression isolation

[Backend imports](../../scripts/api-boundaries.test.mjs) and [frontend imports](../../scripts/web-boundaries.test.mjs) use the actual ESLint configuration. Both now check rule severity during setup. [ADR 0008](../decisions/0008-backend-module-architecture.md) and [ADR 0009](../decisions/0009-frontend-module-architecture.md) define their scope. The [activation hook](../../apps/web/src/features/activation/model/use-activation.ts) keeps credentials outside Query. The [form](../../apps/web/src/features/activation/ui/password-form.tsx) retains the password in the input, with only strength and errors in form state, as recorded in the [experiment log](../experiment.md).

The [startup fixture](../../apps/api/test/integration/startup.test.mjs) supplies valid origin and distinct keys, isolates DATABASE_URL and records child error code, signal and status. R04 passed in the full rerun. The earlier null status remains unexplained.

## Run record

**E1 · Shared evidence for every row.** The owner ran `pnpm.cmd run verify:full` on Windows with Node 22.24.0 on 2026-12-20 from 13:58:02 to 14:00:44 UTC. [Recorded results](../experiment.md#change-04-local-verification-after-fixes) and [runner](../../scripts/verify-full.mjs). Local summary `test-results/verification-1797775082205.json` records HEAD `850de110d64e2d1569b09d034b0ac0d0632022cf` plus working-tree edits. Digest `40465afb5ba040a1746404727435b87f8641782359f833372f1eb62d8468a407` remained stable during the run. This documentation update followed the run. Hosted CI remains pending.

| Evidence | Actual command or nested step | Observed result |
| --- | --- | --- |
| Setup | `pnpm install --frozen-lockfile` | Exit 0 |
| OpenSpec | `openspec validate bootstrap-admin-account --strict` and `openspec validate --all --strict` | Both exited 0 |
| Secrets | Gitleaks 8.24.2 `git /repo --redact` and `dir /source --redact` | Both exited 0 |
| Dependencies | `pnpm audit --audit-level high` | Exit 0. Lower severities unknown |
| V | [pnpm verify](../../scripts/verify.mjs) including lint, typecheck, build, storybook:build, storybook:test, test and bundle inspection | Exit 0. Vitest source links below identify cases in this suite |
| G | `pnpm storybook:test` on Linux Playwright 1.66.0 Noble | Exit 0. 80 catalog combinations and 20 exact PNG matches |

The earlier summary `verification-1797757647416.json` recorded a failed workspace gate and a skipped Linux gate. Only the API boundary file was flagged in the cache. An isolated rerun passed. The exact initial failure was not preserved. The final run passed all eight gates with zero gate skips. No hosted result, test count, per-case timings or production performance claims are inferred.

## Delta evidence

All rows inherit E1 and command V. Catalog links additionally use G. Follow each linked test title to its source. Parameterized cases retain their title templates. The [browser evidence fixture](../../apps/api/test/fixtures/activation-evidence.mjs) supplies account, token and event assertions. The [database integration case](../../apps/api/test/integration/database.test.mjs#L50) invokes the audit helper linked below.

### Administrator bootstrap

[Delta](../../openspec/changes/bootstrap-admin-account/specs/admin-bootstrap/spec.md) · [CLI](../../apps/api/src/cli.ts), [prompts](../../apps/api/src/terminal.ts), [service](../../apps/api/src/modules/accounts/bootstrap-admin.service.ts) and [schema](../../apps/api/drizzle/0002_accounts.sql).

#### Operator boundary

| ID | Scenario | Evidence | Assessment |
| --- | --- | --- | --- |
| B01 | Untrusted terminal | [redirected or cancelled prompts never call creation](../../apps/api/src/terminal.spec.ts#L5)<br>[redirected CLI process refuses creation before configuration or prompts](../../apps/api/test/e2e/browser.test.mjs#L209) | **Direct** — The adapter cancels before creation. The compiled process refuses redirected streams. Individual TTY combinations share the same guard. |
| B02 | Operator access | [operator context resolves audit without health or HTTP and respects pool ownership](../../apps/api/src/app.module.spec.ts#L9)<br>[synthetic CLI to HTTPS activation preserves privacy and rejects replay](../../apps/api/test/e2e/browser.test.mjs#L218) | **Direct** — Nest CLI resolves audit without HealthModule. The in-memory terminal sees the recording warning and needs only the injected runtime pool and origin. |
| B03 | No remote provisioning | [D3 HTTP, CSRF, safe refusals and activation replay](../../apps/api/test/integration/activation-http.test.mjs#L49) | **Direct** — All three provisioning paths return 404. |
| B04 | Confirmed delivery | [synthetic CLI to HTTPS activation preserves privacy and rejects replay](../../apps/api/test/e2e/browser.test.mjs#L218) | **Direct** — The adapter requires exactly one URL, a trusted-channel warning and the stored expiry. Local output markers and report metadata are checked. |
| B05 | Uncertain commit | [uncertain %s does not replay a link](../../apps/api/src/terminal.spec.ts#L16)<br>[lost commit response never appends a contradictory failure](../../apps/api/src/modules/audit/audit.writer.spec.ts#L28) | **Direct** — Simulated commit and delivery errors produce an uncertain result with no second link. The writer discards the ambiguous connection. |

#### Account identity

| ID | Scenario | Evidence | Assessment |
| --- | --- | --- | --- |
| B06 | Normalized lookup | [normalize only case and surrounding whitespace](../../apps/api/src/modules/accounts/activation-token.spec.ts#L4)<br>[operator creates once and corrects or reissues under lock with conditional audit](../../apps/api/test/integration/bootstrap.test.mjs#L54) | **Direct** — The shared helper preserves dots and tags. Creation uses mixed case and padding, then lookup and correction reuse the canonical address. |
| B07 | Invalid input | [normalize only case and surrounding whitespace](../../apps/api/src/modules/accounts/activation-token.spec.ts#L4)<br>[fresh account storage enforces identity, activation state and runtime grants](../../apps/api/test/integration/account-schema.test.mjs#L7)<br>[operator creates once and corrects or reissues under lock with conditional audit](../../apps/api/test/integration/bootstrap.test.mjs#L54) | **Direct** — Blank names, malformed addresses and a normalized conflict fail without provisioning or replacing a link. |
| B08 | Unchanged normalized email | [operator creates once and corrects or reissues under lock with conditional audit](../../apps/api/test/integration/bootstrap.test.mjs#L54) | **Direct** — Equivalent edits preserve the account, token and success count. |

#### Single first administrator

| ID | Scenario | Evidence | Assessment |
| --- | --- | --- | --- |
| B09 | First creation | [synthetic CLI to HTTPS activation preserves privacy and rejects replay](../../apps/api/test/e2e/browser.test.mjs#L218)<br>[fresh account storage enforces identity, activation state and runtime grants](../../apps/api/test/integration/account-schema.test.mjs#L7) | **Direct** — The CLI, marker join, version 1, null activation fields and one digest agree. PostgreSQL supplies a mandatory creation timestamp. |
| B10 | Concurrent creation | [independent provisioning connections, same address %s](../../apps/api/test/integration/bootstrap.test.mjs#L195) | **Direct** — Independent connections race both equal and different emails. One account, marker, token and two grouped successes remain. |
| B11 | Repeat or existing administrator | [operator creates once and corrects or reissues under lock with conditional audit](../../apps/api/test/integration/bootstrap.test.mjs#L54)<br>[fresh account storage enforces identity, activation state and runtime grants](../../apps/api/test/integration/account-schema.test.mjs#L7)<br>[an unmarked administrator still blocks provisioning](../../apps/api/test/integration/bootstrap.test.mjs#L178) | **Partial** — Repeated creation and an unmarked administrator are covered. The permanent marker is protected, but a role change cannot be staged in the ADMIN-only schema. |
| B12 | Protected reference | [fresh account storage enforces identity, activation state and runtime grants](../../apps/api/test/integration/account-schema.test.mjs#L7) | **Direct** — Duplicate and alternate singleton keys fail. Runtime mutation, deletion, truncation and drop fail. The reference survives migration. |

#### Pending administrator maintenance

| ID | Scenario | Evidence | Assessment |
| --- | --- | --- | --- |
| B13 | Wrong target or completed activation | [operator creates once and corrects or reissues under lock with conditional audit](../../apps/api/test/integration/bootstrap.test.mjs#L54)<br>[repeated validation, rejected password, atomic audit rollback, one winner and replay](../../apps/api/test/integration/redemption.test.mjs#L62) | **Direct** — Both commands reject a wrong address and a completed activation. Token state remains stable. |
| B14 | Explicit replacement | [operator creates once and corrects or reissues under lock with conditional audit](../../apps/api/test/integration/bootstrap.test.mjs#L54)<br>[activation racing with maintenance, correction %s, activation first %s](../../apps/api/test/integration/redemption.test.mjs#L142) | **Direct** — Old links fail and replacements work after live and expired reissue. |
| B15 | Early reissue | [operator creates once and corrects or reissues under lock with conditional audit](../../apps/api/test/integration/bootstrap.test.mjs#L54) | **Direct** — At ages zero and 59 seconds the waits are 60 and one second. Token snapshots match. |
| B16 | Correction during cooldown | [operator creates once and corrects or reissues under lock with conditional audit](../../apps/api/test/integration/bootstrap.test.mjs#L54) | **Direct** — At 20 seconds the old link fails and the operator receives 40-second guidance without a URL. |
| B17 | Correction at boundary | [operator creates once and corrects or reissues under lock with conditional audit](../../apps/api/test/integration/bootstrap.test.mjs#L54) | **Direct** — At exactly 60 seconds correction groups revocation, issuance and email change. |
| B18 | Concurrent maintenance | [operator creates once and corrects or reissues under lock with conditional audit](../../apps/api/test/integration/bootstrap.test.mjs#L54)<br>[dynamic plan locks before staging, shares query handle and operation ID](../../apps/api/src/modules/audit/audit.attempt.spec.ts#L53)<br>[two confirmed commands expose only the committed replacement](../../apps/api/test/integration/redemption.test.mjs#L89) | **Direct** — Two confirmed commands queue on the same row. Only the winner outputs a working link. |

### Activation

[Delta](../../openspec/changes/bootstrap-admin-account/specs/account-activation/spec.md) · [Controller](../../apps/api/src/modules/accounts/activation.controller.ts), [service](../../apps/api/src/modules/accounts/activation.service.ts), [repository](../../apps/api/src/modules/accounts/accounts.repository.ts), [client](../../apps/web/src/features/activation/model/use-activation.ts) and [cleanup](../../apps/api/src/modules/accounts/token-cleanup.ts).

#### Single-use activation link

| ID | Scenario | Evidence | Assessment |
| --- | --- | --- | --- |
| A01 | Issuance and persistence | [synthetic CLI to HTTPS activation preserves privacy and rejects replay](../../apps/api/test/e2e/browser.test.mjs#L218)<br>[fresh account storage enforces identity, activation state and runtime grants](../../apps/api/test/integration/account-schema.test.mjs#L7) | **Direct** — Recompute the digest from the delivered token. The marker join, purpose, 24-hour lifetime, unique digest and outstanding-token constraint agree. |
| A02 | Expiry boundary | [expiry between preliminary check and transaction leaves password unset](../../apps/api/test/integration/redemption.test.mjs#L130)<br>[expiry cutoff and independent account salts](../../apps/api/test/integration/redemption.test.mjs#L105) | **Direct** — Validation passes one microsecond before expiry. Validation and activation fail at equality. |
| A03 | Invalid link | [D3 HTTP, CSRF, safe refusals and activation replay](../../apps/api/test/integration/activation-http.test.mjs#L49)<br>[repeated validation, rejected password, atomic audit rollback, one winner and replay](../../apps/api/test/integration/redemption.test.mjs#L62)<br>[activation racing with maintenance, correction %s, activation first %s](../../apps/api/test/integration/redemption.test.mjs#L142) | **Partial** — Both POSTs reject malformed, unknown, expired, revoked and consumed values. The database excludes other purposes, so a wrong-purpose row cannot reach HTTP. |

#### Private browser handoff

| ID | Scenario | Evidence | Assessment |
| --- | --- | --- | --- |
| A04 | First open | [browser loads the API through the development proxy](../../apps/api/test/e2e/browser.test.mjs#L314)<br>[repeated validation, rejected password, atomic audit rollback, one winner and replay](../../apps/api/test/integration/redemption.test.mjs#L62)<br>[synthetic CLI to HTTPS activation preserves privacy and rejects replay](../../apps/api/test/e2e/browser.test.mjs#L218) | **Direct** — The browser checks first history replacement and request order. Two service checks leave success count unchanged. The journey compares the pending record after validation. |
| A05 | Missing fragment | [missing link sends no requests and never mounts a form](../../apps/web/src/features/activation/ui/activation-page.test.tsx#L42)<br>[GRID keyboard journey clears the form and success on reload (blocked fonts %s)](../../apps/api/test/e2e/browser.test.mjs#L392) | **Direct** — The cleaned reload shows reopening guidance. An empty handoff makes no API call and renders no field. |
| A06 | Privacy controls | [synthetic CLI to HTTPS activation preserves privacy and rejects replay](../../apps/api/test/e2e/browser.test.mjs#L218)<br>[browser loads the API through the development proxy](../../apps/api/test/e2e/browser.test.mjs#L314) | **Direct** — The isolated journey checks headers, diagnostics, history, URLs, storage and report metadata. The scan is limited to the recorded surfaces. |
| A07 | Browser request protection | [D3 HTTP, CSRF, safe refusals and activation replay](../../apps/api/test/integration/activation-http.test.mjs#L49)<br>[activation shapes keep policy separate and exclude extra fields](../../apps/api/test/integration/activation-contracts.test.mjs#L6) | **Direct** — Missing Origin, missing proof and additional fields are rejected on both paths before redemption. |
| A08 | Preliminary outage | [manual recovery after $stage keeps the form hidden until validation](../../apps/web/test/integration/routes.test.tsx#L76)<br>[%i during validation is retryable, but after submission leaves the outcome unknown](../../apps/web/test/integration/routes.test.tsx#L147)<br>[propagates %s to the in-flight request](../../apps/web/src/shared/api/http-client.test.ts#L49) | **Direct** — A failed acquisition or validation waits for an explicit retry. The transport separately exercises cancellation and timeout. |
| A09 | Invalidity confirmed | [synthetic CLI to HTTPS activation preserves privacy and rejects replay](../../apps/api/test/e2e/browser.test.mjs#L218)<br>[late responses cannot reopen a cleared or completed page](../../apps/web/src/features/activation/model/activation.reducer.test.ts#L44) | **Direct** — Replay gives generic administrator guidance and no field. Terminal reducer states ignore late checks. |

#### Anonymous CSRF protection

| ID | Scenario | Evidence | Assessment |
| --- | --- | --- | --- |
| A10 | Anonymous bootstrap | [synthetic CLI to HTTPS activation preserves privacy and rejects replay](../../apps/api/test/e2e/browser.test.mjs#L218)<br>[gets proof without credentials in the body and sends it on both POSTs](../../apps/web/src/features/activation/api/activation.api.test.ts#L16)<br>[cookie binding, refresh and exact 15 minute CSRF expiry](../../apps/api/src/infrastructure/csrf/csrf.spec.ts#L5) | **Direct** — A bodyless GET precedes both POSTs. Check host cookie flags, absence of authentication, exact paths and no-store. |
| A11 | Protected requests | [synthetic CLI to HTTPS activation preserves privacy and rejects replay](../../apps/api/test/e2e/browser.test.mjs#L218)<br>[D3 HTTP, CSRF, safe refusals and activation replay](../../apps/api/test/integration/activation-http.test.mjs#L49) | **Direct** — A trusted Chromium session and the HTTP fixture both validate and redeem with bound proof. |
| A12 | Missing or mismatched proof | [cookie binding, refresh and exact 15 minute CSRF expiry](../../apps/api/src/infrastructure/csrf/csrf.spec.ts#L5)<br>[D3 HTTP, CSRF, safe refusals and activation replay](../../apps/api/test/integration/activation-http.test.mjs#L49)<br>[CSRF renewal checks the link once and waits for a new password](../../apps/api/test/e2e/browser.test.mjs#L316) | **Direct** — Both routes reject missing, altered, expired and foreign proofs before successful redemption. |
| A13 | Refresh after failure | [manual recovery after $stage keeps the form hidden until validation](../../apps/web/test/integration/routes.test.tsx#L76)<br>[CSRF renewal checks the link once and waits for a new password](../../apps/api/test/e2e/browser.test.mjs#L316)<br>[manual recovery after %s uses fresh proof and never replays input](../../apps/web/src/features/activation/ui/activation-page.test.tsx#L142) | **Direct** — Manual recovery obtains new proof, validates without a password and waits for fresh input. Only the explicit submission can activate. |
| A14 | Independent proof expiry | [cookie binding, refresh and exact 15 minute CSRF expiry](../../apps/api/src/infrastructure/csrf/csrf.spec.ts#L5)<br>[CSRF renewal checks the link once and waits for a new password](../../apps/api/test/e2e/browser.test.mjs#L316)<br>[D3 HTTP, CSRF, safe refusals and activation replay](../../apps/api/test/integration/activation-http.test.mjs#L49) | **Direct** — Proof validity changes at 900000 ms and renewal preserves database expiry. |

#### Activation HTTP outcomes

| ID | Scenario | Evidence | Assessment |
| --- | --- | --- | --- |
| A15 | Successful requests | [synthetic CLI to HTTPS activation preserves privacy and rejects replay](../../apps/api/test/e2e/browser.test.mjs#L218)<br>[D3 HTTP, CSRF, safe refusals and activation replay](../../apps/api/test/integration/activation-http.test.mjs#L49)<br>[D3 status codes, safe error schemas, empty success and retry seconds](../../apps/api/test/integration/activation-contracts.test.mjs#L17) | **Direct** — The request sequence is 200, 200, 204. Strict schemas and the empty confirmation body are checked. |
| A16 | Request and link errors | [D3 HTTP, CSRF, safe refusals and activation replay](../../apps/api/test/integration/activation-http.test.mjs#L49)<br>[activation shapes keep policy separate and exclude extra fields](../../apps/api/test/integration/activation-contracts.test.mjs#L6) | **Direct** — Malformed JSON, unknown fields and invalid tokens yield distinct contract codes on both routes. |
| A17 | Access refusal | [D3 HTTP, CSRF, safe refusals and activation replay](../../apps/api/test/integration/activation-http.test.mjs#L49)<br>[terminal %i %s offers neither retry nor proof renewal](../../apps/web/test/integration/routes.test.tsx#L135)<br>[CSRF renewal checks the link once and waits for a new password](../../apps/api/test/e2e/browser.test.mjs#L316) | **Direct** — Separate 403 codes and terminal versus renewable UI actions are exercised. |
| A18 | Invalid link takes precedence over password policy | [invalid link takes precedence over password policy and hashing](../../apps/api/src/modules/accounts/activation.service.spec.ts#L7)<br>[D3 HTTP, CSRF, safe refusals and activation replay](../../apps/api/test/integration/activation-http.test.mjs#L49) | **Direct** — Unknown token with a short password skips policy and hash calls. HTTP returns generic invalidity and the original link can still activate. |
| A19 | Password feedback | [D3 HTTP, CSRF, safe refusals and activation replay](../../apps/api/test/integration/activation-http.test.mjs#L49)<br>[%s is announced for the field and editing clears the error](../../apps/web/src/features/activation/ui/activation-page.test.tsx#L107) | **Direct** — All three policy codes have a 422 response and a Russian, field-associated correction. |
| A20 | Throttled response | [shared scoped counters survive restart and reject without extending the wait](../../apps/api/test/integration/activation-http.test.mjs#L140)<br>[a throttled validation shows the server wait and retries only on request](../../apps/web/test/integration/routes.test.tsx#L113)<br>[a throttled double submit waits for a manual check and fresh entry](../../apps/api/test/e2e/browser.test.mjs#L358) | **Direct** — Both paths return 429 with positive seconds. The browser waits and then requires manual retry. |
| A21 | Server failure | [D3 HTTP, CSRF, safe refusals and activation replay](../../apps/api/test/integration/activation-http.test.mjs#L49)<br>[shared scoped counters survive restart and reject without extending the wait](../../apps/api/test/integration/activation-http.test.mjs#L140)<br>[%i during validation is retryable, but after submission leaves the outcome unknown](../../apps/web/test/integration/routes.test.tsx#L147) | **Direct** — CSRF issuance and activation failures return safe 500 responses. Limiter outage returns 503. Recovery avoids credential replay. |

#### Initial password policy

| ID | Scenario | Evidence | Assessment |
| --- | --- | --- | --- |
| A22 | Inclusive bounds | [Unicode code points and spaces at both bounds, local blocklist](../../apps/api/src/modules/accounts/password-policy.spec.ts#L6)<br>[independent salts and exact password input](../../apps/api/src/modules/accounts/password-policy.spec.ts#L15)<br>[synthetic CLI to HTTPS activation preserves privacy and rejects replay](../../apps/api/test/e2e/browser.test.mjs#L218) | **Direct** — Policy accepts both exact Unicode bounds with spaces. Exact hash verification and a spaced browser submission guard against trimming. |
| A23 | Rejected password | [Unicode code points and spaces at both bounds, local blocklist](../../apps/api/src/modules/accounts/password-policy.spec.ts#L6)<br>[D3 HTTP, CSRF, safe refusals and activation replay](../../apps/api/test/integration/activation-http.test.mjs#L49)<br>[%s is announced for the field and editing clears the error](../../apps/web/src/features/activation/ui/activation-page.test.tsx#L107) | **Direct** — Policy checks 14 and 129 code points. Three rejected HTTP requests leave the link usable. The form preserves input and gives specific feedback. |
| A24 | Password controls | [GRID keyboard journey clears the form and success on reload (blocked fonts %s)](../../apps/api/test/e2e/browser.test.mjs#L392)<br>[a throttled double submit waits for a manual check and fresh entry](../../apps/api/test/e2e/browser.test.mjs#L358)<br>[silent password manager fill submits the exact DOM value without a strength event](../../apps/web/src/features/activation/ui/activation-page.test.tsx#L74)<br>[paste is allowed and the live strength estimate stays local](../../apps/web/src/features/activation/ui/activation-page.test.tsx#L86) | **Direct** — Keyboard focus, correction and single submission are exercised. Paste and silent autofill use DOM simulation. |
| A25 | Independent salts | [independent salts and exact password input](../../apps/api/src/modules/accounts/password-policy.spec.ts#L15)<br>[expiry cutoff and independent account salts](../../apps/api/test/integration/redemption.test.mjs#L105) | **Direct** — Two accounts store distinct salts and both hashes verify the same input. |

#### Atomic activation

| ID | Scenario | Evidence | Assessment |
| --- | --- | --- | --- |
| A26 | Successful confirmation | [GRID keyboard journey clears the form and success on reload (blocked fonts %s)](../../apps/api/test/e2e/browser.test.mjs#L392)<br>[synthetic CLI to HTTPS activation preserves privacy and rejects replay](../../apps/api/test/e2e/browser.test.mjs#L218)<br>[one pending POST preserves spaces and leaves both Query caches untouched](../../apps/web/src/features/activation/ui/activation-page.test.tsx#L124) | **Direct** — Confirmed 204 replaces the form, clears the input, leaves only anonymous browser context and cannot restore success on reload. |
| A27 | Redemption race | [repeated validation, rejected password, atomic audit rollback, one winner and replay](../../apps/api/test/integration/redemption.test.mjs#L62) | **Direct** — Independent waiters produce one winning hash and one denial. Replay fails. |
| A28 | Maintenance race | [activation racing with maintenance, correction %s, activation first %s](../../apps/api/test/integration/redemption.test.mjs#L142) | **Direct** — Both lock orders are exercised for reissue and correction. Only the winner advances the version. |
| A29 | Expiry during entry | [expiry between preliminary check and transaction leaves password unset](../../apps/api/test/integration/redemption.test.mjs#L130) | **Direct** — Expiry during the lock wait leaves the password, activation time and consumption time unset. |

#### Uncertain activation result

| ID | Scenario | Evidence | Assessment |
| --- | --- | --- | --- |
| A30 | Still pending | [browser loads the API through the development proxy](../../apps/api/test/e2e/browser.test.mjs#L314)<br>[manual recovery after %s uses fresh proof and never replays input](../../apps/web/src/features/activation/ui/activation-page.test.tsx#L142) | **Direct** — A lost pre-commit submission returns an empty form after a manual check and makes no second activation request. |
| A31 | Indeterminate result | [browser loads the API through the development proxy](../../apps/api/test/e2e/browser.test.mjs#L314)<br>[ambiguous redemption and invalid manual check never assert success or replay a password](../../apps/web/test/integration/routes.test.tsx#L171) | **Direct** — After a hidden committed reply the invalid check advises checking access without presenting confirmation. |
| A32 | Continued outage | [browser loads the API through the development proxy](../../apps/api/test/e2e/browser.test.mjs#L314)<br>[%i during validation is retryable, but after submission leaves the outcome unknown](../../apps/web/test/integration/routes.test.tsx#L147) | **Direct** — A second interrupted check or server error keeps the manual action available. No password is replayed. |

#### Public activation limits

| ID | Scenario | Evidence | Assessment |
| --- | --- | --- | --- |
| A33 | Independent scopes | [shared scoped counters survive restart and reject without extending the wait](../../apps/api/test/integration/activation-http.test.mjs#L140)<br>[a throttled validation shows the server wait and retries only on request](../../apps/web/test/integration/routes.test.tsx#L113) | **Direct** — Independent counters and IPv6 loopback retain capacity. The UI displays the server wait. |
| A34 | Concurrent submissions | [shared scoped counters survive restart and reject without extending the wait](../../apps/api/test/integration/activation-http.test.mjs#L140)<br>[counter keys, scope and window capacity are enforced](../../apps/api/test/integration/account-schema.test.mjs#L42) | **Direct** — Two pools receive 21 eligible submissions. Twenty reach lookup and hashing and one receives 429. |
| A35 | Window boundary | [shared scoped counters survive restart and reject without extending the wait](../../apps/api/test/integration/activation-http.test.mjs#L140) | **Direct** — Restart and refusals preserve the timestamp array. One slot opens at exact expiry. |
| A36 | Throttle before lookup | [shared scoped counters survive restart and reject without extending the wait](../../apps/api/test/integration/activation-http.test.mjs#L140)<br>[a throttled double submit waits for a manual check and fresh entry](../../apps/api/test/e2e/browser.test.mjs#L358) | **Direct** — Spies see no lookup or hash call on rejection. The pending link remains redeemable. |

#### Token retention

| ID | Scenario | Evidence | Assessment |
| --- | --- | --- | --- |
| A37 | Retention boundary | [startup cleanup uses earliest termination, preserves live rows and audit, CLI has no cleanup](../../apps/api/test/integration/activation-http.test.mjs#L265) | **Direct** — Survivor IDs match before and at the cutoff across all termination causes. |
| A38 | Scheduler isolation | [startup cleanup uses earliest termination, preserves live rows and audit, CLI has no cleanup](../../apps/api/test/integration/activation-http.test.mjs#L265)<br>[cleanup isolates failure, skips overlapping passes and retries](../../apps/api/src/modules/accounts/token-cleanup.spec.ts#L6) | **Direct** — CLI startup leaves due rows intact. Two API cleanup passes converge on the expected survivors. |
| A39 | Cleanup failure | [cleanup isolates failure, skips overlapping passes and retries](../../apps/api/src/modules/accounts/token-cleanup.spec.ts#L6)<br>[startup cleanup uses earliest termination, preserves live rows and audit, CLI has no cleanup](../../apps/api/test/integration/activation-http.test.mjs#L265) | **Direct** — The failure is contained and logged once. A later call retries. Startup integration exercises a successful pass. |

### Trusted origin

[Delta](../../openspec/changes/bootstrap-admin-account/specs/application-workspace/spec.md) · [Vite guard](../../apps/web/local-https.ts) and [issuance](../../apps/api/src/modules/accounts/activation-token.ts).

#### Trusted activation origin

| ID | Scenario | Evidence | Assessment |
| --- | --- | --- | --- |
| W01 | Local HTTPS | [synthetic CLI to HTTPS activation preserves privacy and rejects replay](../../apps/api/test/e2e/browser.test.mjs#L218)<br>[GRID keyboard journey clears the form and success on reload (blocked fonts %s)](../../apps/api/test/e2e/browser.test.mjs#L392)<br>[Storybook can serve without the application origin or keys](../../apps/web/test/integration/local-https.test.ts#L55)<br>[review](../../apps/web/catalog.mjs) | **Direct** — Chromium checks trust, root readiness and activation. Storybook resolves without application keys and serves the built catalog. |
| W02 | Missing certificate | [missing TLS material stops startup on matching port %i](../../apps/web/test/integration/local-https.test.ts#L42)<br>[rejects unusable certificates safely (case %#)](../../apps/web/test/integration/local-https.test.ts#L49) | **Direct** — Missing material, invalid PEM and an unsuitable certificate yield a fixed safe error before listening. |
| W03 | Development origin mismatch | [rejects origin or bind mismatch before TLS setup (case %#)](../../apps/web/test/integration/local-https.test.ts#L34) | **Direct** — Invalid scheme, host, port and bind settings stop Vite configuration before TLS reads. The original origin is unchanged. |
| W04 | Invalid origin | [invalid activation origins stop issuance before account or token changes](../../apps/api/test/integration/bootstrap.test.mjs#L11)<br>[reject origin overrides and noncanonical link secrets](../../apps/api/src/modules/accounts/activation-token.spec.ts#L8) | **Direct** — Missing, malformed and non-root origins stop creation or maintenance before writes. The synthetic CLI does not echo the configured address. |
| W05 | Trusted link construction | [invalid activation origins stop issuance before account or token changes](../../apps/api/test/integration/bootstrap.test.mjs#L11)<br>[synthetic CLI to HTTPS activation preserves privacy and rejects replay](../../apps/api/test/e2e/browser.test.mjs#L218) | **Direct** — The configured explicit port survives URL construction and the real browser opens the exact issued path. |

### Audit extensions

[Delta](../../openspec/changes/bootstrap-admin-account/specs/audit-trail/spec.md) · [Writer](../../apps/api/src/modules/audit/audit.writer.ts) and [policies](../../apps/api/src/modules/accounts/accounts.module.ts).

#### Independent attempt recording

| ID | Scenario | Evidence | Assessment |
| --- | --- | --- | --- |
| D01 | Independent refusal | [standalone attempts only expose approved identity and denial reasons](../../apps/api/src/modules/audit/audit.attempt.spec.ts#L27)<br>[synthetic CLI to HTTPS activation preserves privacy and rejects replay](../../apps/api/test/e2e/browser.test.mjs#L218) | **Direct** — Standalone policy tests filter reasons and identity. Replay persists one anonymous denial with a separate operation UUID. |
| D02 | Invalid attempt | [standalone attempts only expose approved identity and denial reasons](../../apps/api/src/modules/audit/audit.attempt.spec.ts#L27) | **Direct** — SUCCESS, an unregistered action and inconsistent identity fail without more inserts. |
| D03 | Independent storage failure | [independent insert failure is bounded to one diagnostic and loss](../../apps/api/src/modules/audit/audit.attempt.spec.ts#L40)<br>[timeout preserves failure and releases a late checkout without writing](../../apps/api/src/modules/audit/audit.writer.spec.ts#L5)<br>[isolated migrations, outage, recovery and audit → verifyWriter](../../apps/api/test/integration/audit-database.mjs) | **Direct** — Insert loss and delayed acquisition increment the counter once and preserve the original error. A late checkout is released. |

#### Bootstrap event grouping

| ID | Scenario | Evidence | Assessment |
| --- | --- | --- | --- |
| D04 | Provisioning history | [synthetic CLI to HTTPS activation preserves privacy and rejects replay](../../apps/api/test/e2e/browser.test.mjs#L218) | **Direct** — The creation pair shares an operation and references the exact account and token. |
| D05 | Replacement history | [operator creates once and corrects or reissues under lock with conditional audit](../../apps/api/test/integration/bootstrap.test.mjs#L54)<br>[dynamic plan locks before staging, shares query handle and operation ID](../../apps/api/src/modules/audit/audit.attempt.spec.ts#L53) | **Direct** — Replacement operations group exact persisted object IDs with correction only when applicable. |
| D06 | Conditional events | [operator creates once and corrects or reissues under lock with conditional audit](../../apps/api/test/integration/bootstrap.test.mjs#L54) | **Direct** — Cooldown omits issuance. After expiry the new operation contains only issuance. |
| D07 | Activation history | [synthetic CLI to HTTPS activation preserves privacy and rejects replay](../../apps/api/test/e2e/browser.test.mjs#L218) | **Direct** — The anonymous pair uses the account and token IDs, a new operation and only the permitted status transition. |
| D08 | Rollback and privacy | [repeated validation, rejected password, atomic audit rollback, one winner and replay](../../apps/api/test/integration/redemption.test.mjs#L62)<br>[denial during planning rolls back and never invokes business work](../../apps/api/src/modules/audit/audit.attempt.spec.ts#L68)<br>[isolated migrations, outage, recovery and audit → verifyWriter](../../apps/api/test/integration/audit-database.mjs)<br>[operator creates once and corrects or reissues under lock with conditional audit](../../apps/api/test/integration/bootstrap.test.mjs#L54) | **Direct** — Rollbacks retain one primary attempt and omit uncommitted IDs. Known targets retain identity. |
| D09 | Sensitive activation data | [synthetic CLI to HTTPS activation preserves privacy and rejects replay](../../apps/api/test/e2e/browser.test.mjs#L218)<br>[D3 HTTP, CSRF, safe refusals and activation replay](../../apps/api/test/integration/activation-http.test.mjs#L49)<br>[operator creates once and corrects or reissues under lock with conditional audit](../../apps/api/test/integration/bootstrap.test.mjs#L54) | **Direct** — Audit fields, credential markers, token digests and rate keys are checked across successful and refused operations. External logging is outside the fixture. |

#### Public activation attempts

| ID | Scenario | Evidence | Assessment |
| --- | --- | --- | --- |
| D10 | Validation results | [repeated validation, rejected password, atomic audit rollback, one winner and replay](../../apps/api/test/integration/redemption.test.mjs#L62)<br>[synthetic CLI to HTTPS activation preserves privacy and rejects replay](../../apps/api/test/e2e/browser.test.mjs#L218)<br>[shared scoped counters survive restart and reject without extending the wait](../../apps/api/test/integration/activation-http.test.mjs#L140)<br>[D3 HTTP, CSRF, safe refusals and activation replay](../../apps/api/test/integration/activation-http.test.mjs#L49) | **Direct** — Successful checks omit events. A real lookup outage records anonymous FAILURE without an invented ID. |
| D11 | Untrusted origin rejection | [D3 HTTP, CSRF, safe refusals and activation replay](../../apps/api/test/integration/activation-http.test.mjs#L49) | **Direct** — Missing and foreign Origin trigger the route-specific anonymous denial. Audit loss preserves 403. |
| D12 | Invalid CSRF proof rejection | [D3 HTTP, CSRF, safe refusals and activation replay](../../apps/api/test/integration/activation-http.test.mjs#L49)<br>[cookie binding, refresh and exact 15 minute CSRF expiry](../../apps/api/src/infrastructure/csrf/csrf.spec.ts#L5)<br>[CSRF renewal checks the link once and waits for a new password](../../apps/api/test/e2e/browser.test.mjs#L316) | **Direct** — Each proof refusal checks action, actor, reason and absent target. Both routes preserve 403 on audit loss. |
| D13 | Rate rejection | [shared scoped counters survive restart and reject without extending the wait](../../apps/api/test/integration/activation-http.test.mjs#L140) | **Direct** — Both scopes record anonymous rate denials without targets and preserve 429 on audit loss. |

## Regression evidence

All 42 durable scenarios from Changes 01–03 are retained. The same E1 revision and V command apply. GRID also uses G for Linux visual evidence.

### Workspace

[Current specification](../../openspec/specs/application-workspace/spec.md) · [Workspace runner](../../scripts/verify.mjs) and [CI](../../.github/workflows/verify.yml).

#### Reproducible installation

| ID | Scenario | Evidence | Assessment |
| --- | --- | --- | --- |
| R01 | Clean installation | [clean frozen install, type error, failed gate and manifest drift](../../scripts/workspace.test.mjs#L8) | **Direct** — An offline installation in an empty fixture checks manifests and separation of the pinned tools. Full hosted Linux installation remains pending. |
| R02 | Dependency drift | [clean frozen install, type error, failed gate and manifest drift](../../scripts/workspace.test.mjs#L8) | **Direct** — An inconsistent manifest fails with the original lockfile intact. |

#### Local development

| ID | Scenario | Evidence | Assessment |
| --- | --- | --- | --- |
| R03 | Local stack starts | [browser loads the API through the development proxy](../../apps/api/test/e2e/browser.test.mjs#L314)<br>[smoke](../../apps/web/smoke.mjs) / [checkTypography](../../apps/web/test/browser/grid.mjs#L95) | **Direct** — A disposable migrated database and HTTPS proxy serve the Russian root and a successful probe. |
| R04 | Invalid settings | [reject invalid settings %s](../../apps/api/test/integration/startup.test.mjs#L17) | **Direct** — The isolated child receives valid unrelated settings and must exit 1 with redacted diagnostics. |

#### Explicit database migrations

| ID | Scenario | Evidence | Assessment |
| --- | --- | --- | --- |
| R05 | Fresh database and repeat execution | [isolated migrations, outage, recovery and audit](../../apps/api/test/integration/database.test.mjs#L50)<br>[fresh account storage enforces identity, activation state and runtime grants](../../apps/api/test/integration/account-schema.test.mjs#L7) | **Direct** — Fresh and repeated migrations preserve business and audit rows, the sentinel and journal order. |
| R06 | Unavailable migration target | [invalid or unreachable migration target is redacted %s](../../apps/api/test/integration/startup.test.mjs#L39) | **Direct** — An unreachable target exits nonzero and the marker stays out of output. |

#### Verification workflow

| ID | Scenario | Evidence | Assessment |
| --- | --- | --- | --- |
| R07 | Healthy revision | [clean frozen install, type error, failed gate and manifest drift](../../scripts/workspace.test.mjs#L8)<br>[isolated migrations, outage, recovery and audit](../../apps/api/test/integration/database.test.mjs#L50)<br>[workspace gates](../../scripts/verify.mjs) | **Direct** — The complete local run exited zero with isolated database fixtures and bundle isolation. |
| R08 | Failed gate | [clean frozen install, type error, failed gate and manifest drift](../../scripts/workspace.test.mjs#L8)<br>[workspace gates](../../scripts/verify.mjs) | **Direct** — The intentionally broken type check propagates failure. The first 7.2 run independently failed at Vitest. |
| R09 | CI policy | [CI policy requires all gates and propagates scanner failures](../../scripts/workflow.test.mjs#L5)<br>[verify job](../../.github/workflows/verify.yml) | **Direct** — The workflow enforces both triggers, read-only permissions and the required steps. The current hosted run is pending. |

### Health

[Current specification](../../openspec/specs/service-health/spec.md) · [Readiness service](../../apps/api/src/modules/health/health.service.ts) and [page](../../apps/web/src/features/health/ui/health-page.tsx).

#### Process liveness

| ID | Scenario | Evidence | Assessment |
| --- | --- | --- | --- |
| R10 | Database outage | [isolated migrations, outage, recovery and audit](../../apps/api/test/integration/database.test.mjs#L50)<br>[strict health responses and OpenAPI snapshot](../../apps/api/test/integration/startup.test.mjs#L6) | **Direct** — Paused PostgreSQL leaves anonymous liveness at 200 with a strict body and no-store. |

#### Database readiness

| ID | Scenario | Evidence | Assessment |
| --- | --- | --- | --- |
| R11 | Successful probe | [isolated migrations, outage, recovery and audit](../../apps/api/test/integration/database.test.mjs#L50)<br>[browser loads the API through the development proxy](../../apps/api/test/e2e/browser.test.mjs#L314) | **Direct** — The API and development proxy both return the expected ready response. |
| R12 | Failed or stalled probe | [deadline includes %i ms acquisition](../../apps/api/src/modules/health/health.service.spec.ts#L6)<br>[isolated migrations, outage, recovery and audit](../../apps/api/test/integration/database.test.mjs#L50)<br>[a valid 503 is a known service state](../../apps/web/src/features/health/ui/health-page.test.tsx#L32) | **Direct** — The two-second deadline covers checkout and a stalled query. HTTP returns an uncached 503 and the UI shows unavailability. |
| R13 | Database recovers | [isolated migrations, outage, recovery and audit](../../apps/api/test/integration/database.test.mjs#L50)<br>[a new visit observes recovery after a 503](../../apps/web/src/features/health/ui/health-page.test.tsx#L72) | **Direct** — The same API recovers after unpause and a new view makes a fresh probe. |

### GRID

[Current specification](../../openspec/specs/grid-foundations/spec.md) · [Catalog](../../apps/web/catalog.mjs), [layout checks](../../apps/web/test/browser/grid.mjs) and [approved views](../../apps/web/baselines).

#### Independent component catalog

| ID | Scenario | Evidence | Assessment |
| --- | --- | --- | --- |
| R14 | Preview without services | [review](../../apps/web/catalog.mjs)<br>[Storybook can serve without the application origin or keys](../../apps/web/test/integration/local-https.test.ts#L55) | **Direct** — Static stories load without application traffic. The Vite hook excludes application TLS requirements. |
| R15 | Production isolation | [production rejects %s](../../apps/web/test/integration/architecture.test.ts#L28)<br>[production allows %s](../../apps/web/test/integration/architecture.test.ts#L37)<br>[generateBundle](../../apps/web/vite.config.ts) | **Direct** — Test, story and fixture modules are rejected during bundle generation. Allowed runtime imports pass. |

#### Shared GRID styling

| ID | Scenario | Evidence | Assessment |
| --- | --- | --- | --- |
| R16 | Inspect the theme | [foundations](../../apps/web/catalog.mjs) | **Direct** — The catalog checks 12 primitives, 13 semantic bindings and 18 metrics against computed values. |
| R17 | Existing application shell | [GRID keyboard journey clears the form and success on reload (blocked fonts %s)](../../apps/api/test/e2e/browser.test.mjs#L392)<br>[smoke](../../apps/web/smoke.mjs) / [checkTypography](../../apps/web/test/browser/grid.mjs#L95) | **Direct** — Heading, readiness, theme and text geometry are exercised in both font modes. |

#### Primary button interaction

| ID | Scenario | Evidence | Assessment |
| --- | --- | --- | --- |
| R18 | Pointer feedback | [interact](../../apps/web/catalog.mjs) | **Direct** — Pointer entry and exit switch background and text and restore the default. |
| R19 | Keyboard activation | [interact](../../apps/web/catalog.mjs)<br>[GRID keyboard journey clears the form and success on reload (blocked fonts %s)](../../apps/api/test/e2e/browser.test.mjs#L392) | **Direct** — Visible keyboard outline and exact activation counts for Enter and Space. |
| R20 | Blocked activation | [interact](../../apps/web/catalog.mjs) | **Direct** — Disabled and pending actions ignore keyboard and pointer input. Pending status is accessible. |

#### Labeled text field

| ID | Scenario | Evidence | Assessment |
| --- | --- | --- | --- |
| R21 | Focus and entry | [interact](../../apps/web/catalog.mjs)<br>[GRID keyboard journey clears the form and success on reload (blocked fonts %s)](../../apps/api/test/e2e/browser.test.mjs#L392) | **Direct** — Tab and label focus, Cyrillic input and hint association are covered. |
| R22 | Validation transition | [validation transition preserves input and restores only its own hint](../../apps/web/src/shared/ui/controls.test.tsx#L7)<br>[%s is announced for the field and editing clears the error](../../apps/web/src/features/activation/ui/activation-page.test.tsx#L107) | **Direct** — Invalid state preserves the value and isolates the message. Correction restores the original description. |
| R23 | Disabled field | [interact](../../apps/web/catalog.mjs) | **Direct** — The disabled control skips focus and preserves its value. |

#### Readable Russian samples

| ID | Scenario | Evidence | Assessment |
| --- | --- | --- | --- |
| R24 | Long localized copy | [checkLayout / checkGlyphs](../../apps/web/test/browser/grid.mjs)<br>[review](../../apps/web/catalog.mjs) | **Direct** — Four widths, two font modes, wrapping, geometric overlap and visible focus are exercised. |
| R25 | Font failure | [foundations](../../apps/web/catalog.mjs)<br>[checkLayout / checkGlyphs](../../apps/web/test/browser/grid.mjs) | **Direct** — Failed font requests leave no packaged face loaded. Canvas glyph comparison covers the Cyrillic samples. |

### Existing audit trail

[Current specification](../../openspec/specs/audit-trail/spec.md) · [Projection](../../apps/api/src/modules/audit/audit.event.ts) and [persistence](../../apps/api/src/modules/audit/audit.repository.ts).

#### Historical event identity

| ID | Scenario | Evidence | Assessment |
| --- | --- | --- | --- |
| R26 | Role changes later | [actor snapshots and inconsistent identities](../../apps/api/src/modules/audit/audit.event.spec.ts#L6)<br>[isolated migrations, outage, recovery and audit → verifyWriter](../../apps/api/test/integration/audit-database.mjs) | **Direct** — Changing the original actor leaves the role snapshot intact. PostgreSQL retains ADMIN. |
| R27 | Non-user actors | [actor snapshots and inconsistent identities](../../apps/api/src/modules/audit/audit.event.spec.ts#L6)<br>[isolated migrations, outage, recovery and audit → verifyWriter](../../apps/api/test/integration/audit-database.mjs)<br>[synthetic CLI to HTTPS activation preserves privacy and rejects replay](../../apps/api/test/e2e/browser.test.mjs#L218) | **Direct** — SYSTEM, CLI and ANONYMOUS identities omit signed-in fields. Unknown targets remain null. |
| R28 | Inconsistent actor | [actor snapshots and inconsistent identities](../../apps/api/src/modules/audit/audit.event.spec.ts#L6)<br>[isolated migrations, outage, recovery and audit](../../apps/api/test/integration/database.test.mjs#L50) | **Direct** — Schema checks and database constraints reject inconsistent actors. |
| R29 | Related events and concurrent operations | [isolated migrations, outage, recovery and audit → verifyWriter](../../apps/api/test/integration/audit-database.mjs) | **Direct** — A three-event batch has distinct IDs, one operation and a different UUID from a concurrent CLI operation. |

#### Protected persistence

| ID | Scenario | Evidence | Assessment |
| --- | --- | --- | --- |
| R30 | Runtime privileges | [isolated migrations, outage, recovery and audit](../../apps/api/test/integration/database.test.mjs#L50) | **Direct** — The runtime login can append and read. All five destructive statements fail and the row survives. |
| R31 | Repeat migration | [isolated migrations, outage, recovery and audit](../../apps/api/test/integration/database.test.mjs#L50) | **Direct** — The same event survives a repeated migration with grants unchanged. |

#### Minimal event data

| ID | Scenario | Evidence | Assessment |
| --- | --- | --- | --- |
| R32 | Creation and edit | [creation, edit, explicit null, excluded-only changes and unknown policies](../../apps/api/src/modules/audit/audit.event.spec.ts#L21)<br>[isolated migrations, outage, recovery and audit → verifyWriter](../../apps/api/test/integration/audit-database.mjs) | **Direct** — Creation omits a previous value. The edit retains only capacity 8 to 12. |
| R33 | No reportable change | [creation, edit, explicit null, excluded-only changes and unknown policies](../../apps/api/src/modules/audit/audit.event.spec.ts#L21) | **Direct** — Excluded-only differences leave both snapshots absent. |
| R34 | Unexpected payload | [creation, edit, explicit null, excluded-only changes and unknown policies](../../apps/api/src/modules/audit/audit.event.spec.ts#L21)<br>[isolated migrations, outage, recovery and audit → verifyWriter](../../apps/api/test/integration/audit-database.mjs) | **Direct** — Nested data and private markers are excluded. Unregistered actions prevent work. |

#### Sensitive value checks

| ID | Scenario | Evidence | Assessment |
| --- | --- | --- | --- |
| R35 | Unsafe explanation or comment | [reject unsafe user values and mask generated text %s](../../apps/api/src/modules/audit/audit.redaction.spec.ts#L8)<br>[isolated migrations, outage, recovery and audit → verifyWriter](../../apps/api/test/integration/audit-database.mjs) | **Direct** — Both text fields reject recognizable secrets before work. The unsafe notification is never sent. |
| R36 | Safe explanation and comment | [safe explanation and comment remain separate](../../apps/api/src/modules/audit/audit.redaction.spec.ts#L15)<br>[isolated migrations, outage, recovery and audit → verifyWriter](../../apps/api/test/integration/audit-database.mjs) | **Direct** — Separate stored fields and a simulated notification keep the internal comment private. |
| R37 | Automated text | [reject unsafe user values and mask generated text %s](../../apps/api/src/modules/audit/audit.redaction.spec.ts#L8)<br>[isolated migrations, outage, recovery and audit → verifyWriter](../../apps/api/test/integration/audit-database.mjs) | **Direct** — The generated value is masked while the event remains in the batch. |

#### Atomic success

| ID | Scenario | Evidence | Assessment |
| --- | --- | --- | --- |
| R38 | Successful transaction | [isolated migrations, outage, recovery and audit → verifyWriter](../../apps/api/test/integration/audit-database.mjs)<br>[synthetic CLI to HTTPS activation preserves privacy and rejects replay](../../apps/api/test/e2e/browser.test.mjs#L218) | **Direct** — A separate connection observes committed changes and related events with server time. |
| R39 | Partial audit failure | [isolated migrations, outage, recovery and audit → verifyWriter](../../apps/api/test/integration/audit-database.mjs)<br>[repeated validation, rejected password, atomic audit rollback, one winner and replay](../../apps/api/test/integration/redemption.test.mjs#L62) | **Direct** — A failed final event aborts staging and leaves no partial success. |
| R40 | Business rollback | [isolated migrations, outage, recovery and audit → verifyWriter](../../apps/api/test/integration/audit-database.mjs) | **Direct** — After staged inserts both denial and technical failure restore the sentinel. |

#### Unsuccessful attempts

| ID | Scenario | Evidence | Assessment |
| --- | --- | --- | --- |
| R41 | Independent attempt record | [isolated migrations, outage, recovery and audit → verifyWriter](../../apps/api/test/integration/audit-database.mjs)<br>[denial during planning rolls back and never invokes business work](../../apps/api/src/modules/audit/audit.attempt.spec.ts#L68) | **Direct** — Operation UUIDs survive independently after rollback without snapshots or raw errors. |
| R42 | Audit unavailable | [isolated migrations, outage, recovery and audit → verifyWriter](../../apps/api/test/integration/audit-database.mjs)<br>[timeout preserves failure and releases a late checkout without writing](../../apps/api/src/modules/audit/audit.writer.spec.ts#L5)<br>[independent insert failure is bounded to one diagnostic and loss](../../apps/api/src/modules/audit/audit.attempt.spec.ts#L40) | **Direct** — Both outcomes survive insert loss. Diagnostics and loss counts are bounded even after a timeout. |

## Owner review

The [Product Owner accepted the final review](../experiment.md#change-04-final-review-approval) and closed task 7.3. R1, R2, R3 and R5 have local regression evidence. The owner accepted the R4 operational limitations and partial coverage of B11 and A03 for the MVP. Revisit B11 when the schema supports a second role and A03 when a second token purpose is added.

Commit, push, draft PR, archive and merge each require separate authorization under the [project workflow](../exploration/git-workflow.md).
