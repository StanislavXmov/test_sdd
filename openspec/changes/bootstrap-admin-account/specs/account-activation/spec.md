# Spec Delta

## Purpose

Let the intended recipient set an initial password once and recover safely from interrupted activation.

## ADDED Requirements

### Requirement: Single-use activation link
The service SHALL bind a cryptographically random 256-bit token to one account and the activation purpose, store only its SHA-256 digest and allow at most one live link per account for 24 hours.

#### Scenario: Issuance and persistence
- **WHEN** a link is issued
- **THEN** a distinct record holds its ID, account, purpose, digest, issuance and expiry times and no recoverable secret

#### Scenario: Expiry boundary
- **WHEN** a pending link is checked immediately before and exactly at issuance plus 24 hours
- **THEN** only the earlier check succeeds even if cleanup has never run

#### Scenario: Invalid link
- **WHEN** a token is unknown, malformed, expired, used, revoked or bound to another purpose
- **THEN** validation and redemption use the same generic invalid-link response without account details or state changes

### Requirement: Private browser handoff
The Russian GRID page SHALL read /activate#token=<token> into memory only, immediately remove the fragment from browser history and check the link before showing the password form.

#### Scenario: First open
- **WHEN** a recipient opens a valid link twice
- **THEN** each page clears the fragment before API calls and POSTs the token to /api/accounts/activation/validate without consuming it, extending expiry or changing the account

#### Scenario: Missing fragment
- **WHEN** the cleaned URL is reloaded or opened without a token
- **THEN** the page requests reopening the original link and displays neither form nor success

#### Scenario: Privacy controls
- **WHEN** a browser loads the page and uses either activation endpoint
- **THEN** responses prohibit storage, the page sets no-referrer and no secret enters request URLs, referrers, persistent client storage, logs or diagnostics

#### Scenario: Browser request protection
- **WHEN** an activation request has an untrusted or missing Origin, invalid CSRF proof or unknown fields
- **THEN** the server rejects it before business changes and exposes no internal diagnostics

#### Scenario: Preliminary outage
- **WHEN** the first check times out or the service is unavailable
- **THEN** the token remains in memory and only manual retry repeats the check without a reload

#### Scenario: Invalidity confirmed
- **WHEN** a preliminary check reports an invalid link
- **THEN** the page clears the token and shows a generic message directing the recipient to request a new link

### Requirement: Anonymous CSRF protection
The activation page SHALL obtain a signed token from public GET /api/security/csrf before preliminary validation. Both activation POST routes SHALL require the trusted Origin and an X-CSRF-Token bound to the anonymous browser cookie.

#### Scenario: Anonymous bootstrap
- **WHEN** a recipient opens the cleaned activation page with the link token in memory
- **THEN** the browser obtains a non-cacheable CSRF response and a secure host-only anonymous cookie without sending the link secret or creating an authenticated session

#### Scenario: Protected requests
- **WHEN** either POST carries the trusted Origin and a valid signed header bound to its cookie
- **THEN** the request passes the CSRF check while all independent activation checks still apply

#### Scenario: Missing or mismatched proof
- **WHEN** either POST lacks the header or cookie, uses tampered, expired or cross-browser proof, or lacks a trusted Origin
- **THEN** the request is rejected without consuming the link, changing the account or exposing secrets

#### Scenario: Refresh after failure
- **WHEN** the user retries CSRF acquisition after a failed request or expired proof
- **THEN** the page can obtain fresh proof without extending the activation period or automatically resending a password

#### Scenario: Independent proof expiry
- **WHEN** otherwise valid proof is presented just before and exactly 15 minutes after issue
- **THEN** only the earlier proof passes and manual renewal leaves the activation link's original expiry unchanged

### Requirement: Activation HTTP outcomes
The three public routes SHALL use explicit HTTP statuses and a single code field for JSON errors. The client SHALL localize messages without displaying server diagnostics.

#### Scenario: Successful requests
- **WHEN** proof issuance, preliminary validation and final activation succeed in order
- **THEN** the responses are 200 with proof, 200 without account details and 204 with no body after commit

#### Scenario: Request and link errors
- **WHEN** either POST receives malformed JSON or unknown fields, or a well-formed request with an invalid activation token
- **THEN** the first two cases return 400 INVALID_REQUEST and all invalid links return 400 INVALID_ACTIVATION_TOKEN

#### Scenario: Access refusal
- **WHEN** either POST lacks a trusted Origin or presents invalid CSRF proof with a trusted Origin
- **THEN** the response is respectively 403 ORIGIN_REJECTED or 403 CSRF_INVALID and only the latter offers manual proof renewal

#### Scenario: Invalid link takes precedence over password policy
- **WHEN** a structurally valid activation request passes Origin, CSRF and rate checks but contains an invalid activation token and a policy-rejected password
- **THEN** the API returns 400 INVALID_ACTIVATION_TOKEN
- **AND** password policy evaluation and hashing are skipped
- **AND** no account or activation token state changes

#### Scenario: Password feedback
- **WHEN** the activation link passes the initial eligibility check and the password is short, long or locally blocked
- **THEN** the response is 422 with PASSWORD_TOO_SHORT, PASSWORD_TOO_LONG or PASSWORD_BLOCKED respectively and the page displays the corresponding Russian guidance

#### Scenario: Throttled response
- **WHEN** either POST exceeds its limit
- **THEN** the response is 429 RATE_LIMIT_EXCEEDED with Retry-After in seconds

#### Scenario: Server failure
- **WHEN** a public route encounters temporary unavailability or an unexpected internal error
- **THEN** it returns 503 SERVICE_UNAVAILABLE or 500 INTERNAL_ERROR respectively without SQL, exceptions, stack traces or secrets
- **AND** an uncertain final outcome offers manual validation without automatically replaying the password

### Requirement: Initial password policy
The service SHALL accept 15 through 128 Unicode code points including spaces, reject locally listed common or compromised passwords and store only an Argon2id hash with a fresh random salt.

#### Scenario: Inclusive bounds
- **WHEN** otherwise eligible passphrases of 15 and 128 code points including Unicode and spaces are submitted separately
- **THEN** both are accepted without trimming, mandatory character classes or external password disclosure

#### Scenario: Rejected password
- **WHEN** a valid link accompanies a password of 14 or 129 code points or a locally blocked password
- **THEN** the user receives specific feedback without echo or truncation and the link remains usable

#### Scenario: Password controls
- **WHEN** the recipient uses a keyboard, paste or a password manager
- **THEN** the labeled GRID form supports entry, a local strength indicator, accessible validation and one pending submission at a time

#### Scenario: Independent salts
- **WHEN** two isolated accounts set the same allowed password
- **THEN** their stored hashes differ and verify the exact input without exposing hashes in responses

### Requirement: Atomic activation
POST /api/accounts/activate SHALL recheck eligibility and expiry at redemption, set the initial hash and activation time, advance the account version, mark ACTIVE and consume the token atomically without starting a session.

#### Scenario: Successful confirmation
- **WHEN** the server confirms activation
- **THEN** the page clears both secrets and replaces the form on /activate with a Russian GRID confirmation that the page can be closed, without personal data, sign-in action or session cookie

#### Scenario: Redemption race
- **WHEN** two submissions use the same live link concurrently
- **THEN** exactly one password wins and further replay changes nothing

#### Scenario: Maintenance race
- **WHEN** activation races with confirmed correction or reissue
- **THEN** the first successful commit wins, so activation prevents maintenance and maintenance prevents old-link activation

#### Scenario: Expiry during entry
- **WHEN** a token expires after validation but before the final eligibility check
- **THEN** activation fails generically without updating the password or activation time

### Requirement: Uncertain activation result
After losing a final response the client SHALL clear the password, retain only the in-memory token and offer a manual status check without resubmitting credentials or claiming success.

#### Scenario: Still pending
- **WHEN** manual validation succeeds after a lost response
- **THEN** the empty password form returns

#### Scenario: Indeterminate result
- **WHEN** manual validation finds an invalid token after a lost response
- **THEN** the page clears the token, explains that activation might have succeeded and advises checking access without asserting success

#### Scenario: Continued outage
- **WHEN** the manual status check also times out
- **THEN** the user can retry the check manually without resending the password

### Requirement: Public activation limits
The service SHALL independently admit up to 60 validation requests and 20 activation submissions per IP in any rolling 60 seconds before expensive processing. State SHALL survive API restarts and be shared across instances without storing raw IPs in counters.

#### Scenario: Independent scopes
- **WHEN** one office IP reaches its validation limit
- **THEN** the next validation receives HTTP 429 with Retry-After and visible wait guidance while activation and another IP retain their own allowances

#### Scenario: Concurrent submissions
- **WHEN** 21 simultaneous submissions from one IP reach two instances with empty counters
- **THEN** at most 20 reach activation processing and one is throttled when all 21 otherwise qualify

#### Scenario: Window boundary
- **WHEN** the oldest admitted request in a full window reaches age 60 seconds after a restart
- **THEN** one slot becomes available per expired timestamp and prior throttled retries have not postponed it

#### Scenario: Throttle before lookup
- **WHEN** a request exceeds the applicable limit
- **THEN** the service skips token lookup and password hashing and leaves account and link unchanged

### Requirement: Token retention
The API SHALL automatically remove token rows due 24 hours after the earliest of consumption, revocation or expiry at startup and every 15 minutes under normal operation. Audit history SHALL survive cleanup.

#### Scenario: Retention boundary
- **WHEN** cleanup runs just before and at the due time for each termination cause
- **THEN** the earlier run retains the record and the latter removes it, including when a later revocation followed expiry

#### Scenario: Scheduler isolation
- **WHEN** the CLI runs between API cleanup passes
- **THEN** it starts no cleanup and overlapping API passes safely converge without deleting live tokens

#### Scenario: Cleanup failure
- **WHEN** a cleanup pass fails
- **THEN** a safe technical message is emitted, the API keeps serving and the next scheduled pass retries
