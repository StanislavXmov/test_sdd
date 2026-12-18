# Security decisions | Explore checkpoint 3

Owner selections from steps 44–52 for the public learning project. See the [audit trail specification](../../openspec/specs/audit-trail/spec.md) and [verified controls](../verification/establish-audit-trail.md) for Change 03. Other planning inputs include [account transitions](edge-cases.md) and [approved cross-policy decisions](mvp-audit.md).

## 44. Passwords

Apply the same checks to activation, recovery and password change. Accept 15–128 characters including Unicode and spaces. Reject overlength input without truncation. Check a local list of common and compromised passwords. Support paste, password managers, specific rejection feedback and a strength indicator. Do not send passwords to external services. Require replacement on evidence of compromise. No mandatory character classes or scheduled changes.

Use Argon2id with a unique random salt per password. Benchmark from 19 MiB memory, two iterations and parallelism one. Never expose passwords or hashes through logs or API responses. An authenticated password change requires the current password and revokes other sessions.

## 45. Failed sign-ins

Count consecutive failures per account in PostgreSQL across restarts. Apply an additional IP limit that accommodates shared office addresses. Return the same generic sign-in failure for unknown, blocked and incorrect credentials. Audit failures without disclosing secrets.

| Consecutive failures | Delay before next check |
|---|---|
| 1–4 | None |
| 5 | 30 seconds |
| 6 | 1 minute |
| 7 | 5 minutes |
| 8 | 15 minutes |
| 9 or more | 30 minutes |

Attempts during a delay do not extend it. Reset after success or 30 minutes without a new failed password check. Throttling leaves administrative account status and existing sessions unchanged.

## 46. Session lifetime and reauthentication

Use the [same-origin session design](architecture.md). Rotate the session identifier on authentication. The server enforces 30 minutes idle and 12 hours absolute. Explicit user actions such as navigation, date selection, edits and controls count through rate-limited activity signals. Mouse movement, SSE events and reconnection, background refreshes and polling do not count.

Warn two minutes before idle expiry and offer an explicit continue action. Synchronize logout across tabs. Close associated SSE streams on revocation. A fresh login is required at absolute expiry. A password check older than five minutes requires reauthentication for critical actions. Confirmation cannot extend the absolute lifetime.

Critical actions include role changes, blocking an administrator, initiating another user's password reset and room deactivation with bulk cancellations. Apply the same privileged confirmation policy when issuing account links. See [administrative scenarios](edge-cases.md) and [D1](mvp-audit.md) for unblock and emergency CLI recovery.

## 47. Activation and recovery

| Purpose | Validity | Result |
|---|---|---|
| First activation | 24 hours | Set initial password, then sign in |
| Password recovery | 1 hour | Replace password, revoke all sessions, then sign in |

Generate a cryptographically random 256-bit token bound to the account and purpose. Persist only its SHA-256 digest. Allow one live link per account, one issuance per minute. Reissue invalidates the previous link. Blocking and relevant role changes invalidate outstanding links.

Show the link once to the authorized issuer for trusted delivery over HTTPS. Opening the page never consumes it. Consume it atomically with a successful password update so concurrent submissions have one winner. Prevent referrer leakage and redact links throughout proxy, CLI, application and audit logging. Never start a session automatically.

## 48–49. Authorization and privacy

Default to denial. Explicitly identify public endpoints. Check each API request using role, ownership, action, resource status and field permissions. Validate input with Zod, reject unknown fields and serialize only allowed fields. Apply equivalent filtering to SSE, search, history and notification details. Enforce CSRF token and Origin checks on state changes. Do not allow cross-origin clients by default. Protect or disable production Swagger. Keep internal diagnostics out of error responses.

- Employees see their own account and booking details. Others see the organizer's name on current or upcoming bookings, without email, role, account status, meeting content, participant count or cancellation reason. Historical occupancy is anonymous to peers.
- Administrators see full business records under the [product permissions](product.md). No user can retrieve password or token hashes.
- Minimize collection. Pseudonymize technical log identifiers. Exclude meeting content from logs and metrics. No personal data in external analytics, CI artifacts or demonstration fixtures. Clear client caches at logout and prevent shared caching of sensitive responses. Restrict backup access.

## 49.1. Retention boundaries

| Data | Target | MVP handling |
|---|---|---|
| Bookings | 1 year | Defer automatic anonymization |
| Audit entries | 1 year | Defer automatic deletion |
| Read / unread notifications | 30 / 90 days | Defer automatic deletion |
| Continuously blocked accounts | 12 months | Defer irreversible anonymization |
| Technical logs | 30 days | Automatic rotation |
| Expired sessions | 24 hours after expiry | Automatic cleanup |
| Used or expired tokens | 24 hours after use or expiry | Automatic cleanup |
| Backup archives | 30 days | Automatic rotation |

Validity ends independently of cleanup. Business data may remain beyond targets during the MVP. Require a retention review before handling real employee data. Screening past calendar dates is separate from physical storage. Future anonymization must consider linked records and recovery from backups.

## 50–52. Operations

See [secrets and recovery](infrastructure.md) and [basic security checks](testing.md). The public repository uses synthetic examples only. Revisit privacy obligations before real deployment. No compliance certification is claimed.
