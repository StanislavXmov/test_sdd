# service-health Specification

## Purpose

Allow local operators and automated checks to distinguish a running API from a usable database connection.

## Requirements

### Requirement: Process liveness
The API SHALL expose a public, uncached liveness signal independent of PostgreSQL.

#### Scenario: Database outage
- **WHEN** an anonymous client requests GET `/api/health/live` while the API is running and PostgreSQL is unreachable
- **THEN** the response is HTTP 200 with only `{"status":"ok"}` and Cache-Control containing `no-store`

### Requirement: Database readiness
The API SHALL expose a public, uncached readiness signal based on a fresh database probe with a two-second timeout including connection acquisition.

#### Scenario: Successful probe
- **WHEN** an anonymous client requests GET `/api/health/ready` and the database probe succeeds
- **THEN** the response is HTTP 200 with only `{"status":"ready"}` and Cache-Control containing `no-store`

#### Scenario: Failed or stalled probe
- **WHEN** the readiness probe fails or reaches its timeout
- **THEN** the response is HTTP 503 with only `{"status":"unavailable"}` and Cache-Control containing `no-store`

#### Scenario: Database recovers
- **WHEN** the database accepts queries again after a failed readiness check
- **THEN** the next successful probe returns HTTP 200 without restarting the API
