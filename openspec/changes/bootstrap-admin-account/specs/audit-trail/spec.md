# Spec Delta

## ADDED Requirements

### Requirement: Independent attempt recording
The audit interface SHALL accept independent DENIED and FAILURE attempts only, enforce registered actor, action, field and reason policies and preserve the original outcome on audit loss.

#### Scenario: Independent refusal
- **WHEN** a caller reports a denial without a business transaction
- **THEN** one DENIED event persists with an operation UUID, approved reason and known target only, without any SUCCESS event

#### Scenario: Invalid attempt
- **WHEN** a caller supplies SUCCESS, an unknown action or invalid actor
- **THEN** no event persists and the caller receives a safe validation error

#### Scenario: Independent storage failure
- **WHEN** recording an attempt fails or times out
- **THEN** the original response survives, one safe diagnostic is emitted and the loss count increases once without recursive retries

### Requirement: Bootstrap event grouping
Each successful business operation SHALL atomically record distinct events for actual changes with a common operation UUID, CLI for operator commands and ANONYMOUS for public activation.

#### Scenario: Provisioning history
- **WHEN** creation commits
- **THEN** ADMIN_BOOTSTRAP_CREATED and ACTIVATION_TOKEN_ISSUED identify their respective account and token records

#### Scenario: Replacement history
- **WHEN** a live link is replaced by reissue or email correction
- **THEN** ACTIVATION_TOKEN_REVOKED and ACTIVATION_TOKEN_ISSUED share the operation with ADMIN_BOOTSTRAP_EMAIL_CORRECTED only when email changed

#### Scenario: Conditional events
- **WHEN** correction revokes a live link during cooldown or reissue replaces an expired link
- **THEN** the former records correction and revocation without issuance and the latter records issuance without a false live revocation

#### Scenario: Activation history
- **WHEN** redemption commits
- **THEN** ACCOUNT_ACTIVATED and ACTIVATION_TOKEN_CONSUMED identify the account and token without attributing a signed-in actor

#### Scenario: Rollback and privacy
- **WHEN** a business rule rejects the operation or a confirmed failure interrupts any required write
- **THEN** no partial business change or success event survives and an independent DENIED or FAILURE attempt targets the primary action

#### Scenario: Sensitive activation data
- **WHEN** events and diagnostics are inspected after success and failure
- **THEN** no names, email values, activation links, passwords, tokens, digests, raw IPs or IP HMACs appear

### Requirement: Public activation attempts
Preliminary checks SHALL omit success events. The system SHALL independently record refusals and technical failures as ANONYMOUS under the requested action.

#### Scenario: Validation results
- **WHEN** a preliminary check succeeds, rejects a link or encounters a technical failure
- **THEN** only the latter two emit ACTIVATION_TOKEN_VALIDATION with DENIED and FAILURE respectively and a token row ID only if reliably known

#### Scenario: Untrusted origin rejection
- **WHEN** either activation POST lacks a trusted Origin
- **THEN** before token lookup the service attempts one ANONYMOUS DENIED event with reason ORIGIN_REJECTED under ACTIVATION_TOKEN_VALIDATION or ACCOUNT_ACTIVATED according to the route
- **AND** the event omits the object ID, Origin, IP address, cookies, tokens and hashes
- **AND** audit loss preserves HTTP 403 ORIGIN_REJECTED

#### Scenario: Invalid CSRF proof rejection
- **WHEN** either activation POST has a trusted Origin but missing, expired, tampered or mismatched CSRF proof
- **THEN** before token lookup the service attempts one ANONYMOUS DENIED event with reason CSRF_INVALID under ACTIVATION_TOKEN_VALIDATION or ACCOUNT_ACTIVATED according to the route
- **AND** the event omits the object ID, Origin, IP address, cookies, tokens and hashes
- **AND** audit loss preserves HTTP 403 CSRF_INVALID

#### Scenario: Rate rejection
- **WHEN** either public endpoint throttles a request
- **THEN** each refusal records DENIED with RATE_LIMIT_EXCEEDED under ACTIVATION_TOKEN_VALIDATION or ACCOUNT_ACTIVATED without an object ID and even audit loss preserves HTTP 429
