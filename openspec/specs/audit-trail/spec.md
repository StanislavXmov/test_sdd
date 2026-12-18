# audit-trail Specification

## Purpose

Preserve a trustworthy history of business operations while protecting credentials and private meeting details.

## Requirements

### Requirement: Historical event identity
Each event SHALL retain a unique event ID, server timestamp, operation UUID, typed actor, action, object type, object ID when known and outcome. Related events SHALL share one operation UUID.

#### Scenario: Role changes later
- **WHEN** an administrator performs an audited action and later becomes an employee
- **THEN** the original USER event retains the user ID and administrator role at the time of the action

#### Scenario: Non-user actors
- **WHEN** a background job, server command and unauthenticated attempt produce events
- **THEN** the actors are SYSTEM, CLI and ANONYMOUS respectively, without attributed user IDs or roles
- **AND** an unknown target has no fabricated ID

#### Scenario: Inconsistent actor
- **WHEN** a USER event lacks a historical role or a non-user actor carries a user ID
- **THEN** the invalid event is rejected and no such row persists

#### Scenario: Related events and concurrent operations
- **WHEN** one operation records a parent action and two affected objects while another operation runs
- **THEN** the three distinct events share one operation UUID and the other operation uses a different UUID

### Requirement: Protected persistence
The application SHALL expose no audit editing or deletion facility. PostgreSQL SHALL permit the runtime role to append and read events while preventing alteration or removal of history.

#### Scenario: Runtime privileges
- **WHEN** the runtime role inserts and reads an event and then independently attempts UPDATE, DELETE, TRUNCATE, ALTER and DROP on the audit table
- **THEN** the insert and read succeed, each destructive statement fails and the original row remains intact

#### Scenario: Repeat migration
- **WHEN** explicit migrations run again after an event was recorded
- **THEN** the same event remains readable exactly once and runtime restrictions still apply

### Requirement: Minimal event data
The system SHALL project only fields allowed for the action and retain only changed values. It SHALL exclude passwords, hashes, tokens, cookies, activation and reset links, meeting titles and descriptions, IP addresses, user agents and session identifiers from audit records and audit diagnostics.

#### Scenario: Creation and edit
- **WHEN** an object is created and its capacity later changes from 8 to 12 with other fields unchanged
- **THEN** creation has only an allowed after snapshot and the edit contains only capacity 8 before and 12 after

#### Scenario: No reportable change
- **WHEN** an event has no state transition or only excluded fields changed
- **THEN** the event has neither before nor after values

#### Scenario: Unexpected payload
- **WHEN** input includes extra fields, nested private meeting data or credentials alongside allowed data
- **THEN** only explicitly allowed values survive and no excluded values appear in audit diagnostics
- **AND** an action without a field policy cannot persist an event

### Requirement: Sensitive value checks
The system SHALL inspect allowed values for recognizable secrets before persistence and reject affected user input without echoing it. Administrative explanations and internal comments SHALL remain separate.

#### Scenario: Unsafe explanation or comment
- **WHEN** either field contains an activation URL, reset URL, bearer credential or labeled password
- **THEN** the operation is rejected with a safe correction message before business writes or notification delivery
- **AND** neither the event nor diagnostics contain the sensitive input

#### Scenario: Safe explanation and comment
- **WHEN** both fields pass the action policy and value checks
- **THEN** the event preserves them separately and the administrator-only comment is absent from the user-facing explanation

#### Scenario: Automated text
- **WHEN** an allowed system-generated text field contains a recognized secret
- **THEN** the event retains its identity and replaces the affected text with a redaction marker before storage

### Requirement: Atomic success
An audited business change and all its SUCCESS events SHALL commit together or roll back together.

#### Scenario: Successful transaction
- **WHEN** an audited change commits
- **THEN** a separate connection can read the business change and every required SUCCESS event with its action, target and server timestamp

#### Scenario: Partial audit failure
- **WHEN** the last required event fails validation or insertion after an earlier event was written
- **THEN** no business change or SUCCESS event for that operation persists and the caller receives no success

#### Scenario: Business rollback
- **WHEN** business processing aborts after inserting a SUCCESS event
- **THEN** rollback removes that event along with the business writes

### Requirement: Unsuccessful attempts
The system SHALL record rule or access refusals as DENIED and technical errors as FAILURE independently of rolled-back work. Failure to record either outcome SHALL preserve the original result, emit a safe technical error and increment an audit loss counter.

#### Scenario: Independent attempt record
- **WHEN** a rule denies one attempt and a technical error aborts another with audit storage available
- **THEN** their DENIED and FAILURE events survive independently with the respective original operation IDs and no raw exceptions or uncommitted changes

#### Scenario: Audit unavailable
- **WHEN** recording a DENIED or FAILURE event fails
- **THEN** the caller receives the original result, one safe diagnostic is emitted and the counter increases by one without recursive audit attempts
