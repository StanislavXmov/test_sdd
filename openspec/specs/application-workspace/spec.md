# application-workspace Specification

## Purpose

Give contributors a reproducible way to start and verify both applications from a fresh checkout.

## Requirements

### Requirement: Reproducible installation
The workspace SHALL support locked installation on Windows x64 and Linux CI with documented prerequisites and preserve the separate OpenSpec bootstrap.

#### Scenario: Clean installation
- **WHEN** a contributor runs the documented frozen install on a clean checkout
- **THEN** web, API and contracts dependencies resolve without modifying tracked files or installing application dependencies under `.tools`

#### Scenario: Dependency drift
- **WHEN** a dependency manifest disagrees with the committed application lockfile
- **THEN** frozen installation exits nonzero and leaves the lockfile unchanged

### Requirement: Local development
The documented startup sequence SHALL serve the web client and route API requests through the same browser origin.

#### Scenario: Local stack starts
- **WHEN** a developer starts PostgreSQL, runs migrations and starts both applications with valid configuration
- **THEN** the root page displays Russian text and a request to `/api/health/ready` on that origin returns HTTP 200

#### Scenario: Invalid settings
- **WHEN** the database connection setting is missing or malformed
- **THEN** the API exits nonzero before listening and identifies the invalid setting without printing its value

### Requirement: Explicit database migrations
The workspace SHALL apply pending migrations only by explicit command and preserve existing data on repeated runs.

#### Scenario: Fresh database and repeat execution
- **WHEN** migrations run twice against a fresh database with a synthetic sentinel inserted between runs
- **THEN** the baseline migration is recorded once and the sentinel remains intact

#### Scenario: Unavailable migration target
- **WHEN** the migration command cannot connect to its target
- **THEN** it exits nonzero without exposing credentials or recording success

### Requirement: Verification workflow
The workspace SHALL provide a common verification entry point for contributors and CI on pull requests and pushes to master.

#### Scenario: Healthy revision
- **WHEN** verification runs with the documented prerequisites on a valid revision
- **THEN** lint, type checks, automated tests with isolated PostgreSQL, API contract checks and both builds succeed without changing development data

#### Scenario: Failed gate
- **WHEN** a required check fails
- **THEN** verification reports the failed check and returns a failing result

#### Scenario: CI policy
- **WHEN** a pull request or master push is checked
- **THEN** CI requires frozen installation, workspace verification, strict OpenSpec validation, secret scanning and dependency auditing to pass
