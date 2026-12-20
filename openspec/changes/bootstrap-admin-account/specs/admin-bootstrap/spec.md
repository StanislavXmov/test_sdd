# Spec Delta

## Purpose

Allow a trusted host operator to provision the first administrator and correct the handoff before activation.

## ADDED Requirements

### Requirement: Operator boundary
Only a host-authorized operator with restricted runtime credentials SHALL use the interactive server commands. Each command SHALL require confirmation and a trusted terminal before mutation.

#### Scenario: Untrusted terminal
- **WHEN** input or output is redirected, including error output, or confirmation is declined
- **THEN** the command exits without changing business data or revealing a link

#### Scenario: Operator access
- **WHEN** a host operator starts a command without migration credentials
- **THEN** it runs without an HTTP listener or an extra application secret and warns against session recording

#### Scenario: No remote provisioning
- **WHEN** a client attempts creation, correction or reissue over HTTP
- **THEN** no such route is available

#### Scenario: Confirmed delivery
- **WHEN** issuance commits successfully
- **THEN** the operator sees the link once with its expiry and trusted delivery guidance, with no copy in logs or files

#### Scenario: Uncertain commit
- **WHEN** commit confirmation is lost
- **THEN** the CLI reports an unknown result without a link, automatic retry or definite failure claim

### Requirement: Account identity
The system SHALL validate nonblank first and last names and a valid email, trim surrounding email whitespace, lowercase the entire address and enforce uniqueness on that value.

#### Scenario: Normalized lookup
- **WHEN** the operator supplies a padded mixed-case email for creation, lookup or correction
- **THEN** all commands use the same normalized value preserving dots and plus tags

#### Scenario: Invalid input
- **WHEN** a required value is blank, the address is malformed or a replacement collides with another normalized email
- **THEN** the command rejects the input without changing the account or token

#### Scenario: Unchanged normalized email
- **WHEN** the replacement email equals the current email after normalization
- **THEN** the command rejects the correction
- **AND** the account version remains unchanged
- **AND** the existing activation link remains unchanged
- **AND** no replacement link is issued

### Requirement: Single first administrator
The system SHALL permit pnpm admin:create only when no administrator or prior bootstrap record exists and commit provisioning as one operation.

#### Scenario: First creation
- **WHEN** an operator confirms the prompted names and email on a fresh installation
- **THEN** one versioned ADMIN in PENDING_ACTIVATION with creation time, null password hash and null activation time, one permanent bootstrap reference and one activation link result

#### Scenario: Concurrent creation
- **WHEN** two operators confirm creation with different emails concurrently
- **THEN** exactly one succeeds and the other is denied without leaving a second account or token

#### Scenario: Repeat or existing administrator
- **WHEN** creation is repeated, another administrator exists or the initial administrator later changes role
- **THEN** creation is denied without replacing any link

#### Scenario: Protected reference
- **WHEN** runtime credentials attempt to change, remove, truncate or duplicate the bootstrap reference
- **THEN** the original account reference survives unchanged and no second record exists

### Requirement: Pending administrator maintenance
The system SHALL restrict pnpm admin:reissue and pnpm admin:correct-email to the original pending administrator, matched by current email. Both SHALL warn about revocation and require confirmation.

#### Scenario: Wrong target or completed activation
- **WHEN** the supplied email does not match the pending bootstrap administrator or activation has completed
- **THEN** neither command changes data or issues a link

#### Scenario: Explicit replacement
- **WHEN** a confirmed reissue occurs at least 60 seconds after issuance, including after expiry
- **THEN** one new link works and the previous link cannot be used

#### Scenario: Early reissue
- **WHEN** reissue is requested before 60 seconds have elapsed
- **THEN** the current link is unchanged and the remaining wait is displayed

#### Scenario: Correction during cooldown
- **WHEN** the operator confirms current and new addresses 20 seconds after issuance
- **THEN** the same account retains its history, changes email and immediately loses its old link, with instructions to reissue using the new email after 40 seconds

#### Scenario: Correction at boundary
- **WHEN** the operator confirms a correction exactly 60 seconds after issuance
- **THEN** email change, old link invalidation and new issuance commit together

#### Scenario: Concurrent maintenance
- **WHEN** two commands confirm the same account version
- **THEN** only the first committed change applies and the stale command cannot overwrite it or expose a replacement link
