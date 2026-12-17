# Proposal

## Why

The repository contains discovery records and OpenSpec tooling only. Roadmap step 01 gives developers a repeatable way to run the web client and API against PostgreSQL and detect failures before feature work begins.

## What Changes

- Provide a locked TypeScript workspace with independent web and API builds and shared transport contracts.
- Start a local database, apply explicit migrations and run a minimal Russian web page with same-origin API access.
- Expose process liveness and database readiness without disclosing diagnostics.
- Run automated checks locally and on GitHub Actions with isolated test data. Document verified commands.

## Capabilities

### New Capabilities

- `application-workspace` — reproducible installation, local startup, migration and verification.
- `service-health` — stable HTTP signals for process and database availability.

### Modified Capabilities

## Impact

Introduces application dependencies, development Compose, CI and two public GET endpoints. The existing Windows OpenSpec bootstrap stays independent. GRID, authentication, business records, audit events, production deployment and metrics remain in later roadmap steps.
