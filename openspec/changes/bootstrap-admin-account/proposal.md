## Why

A fresh installation has no administrator and no safe way to establish one. The first operator needs a recoverable handoff to the intended administrator before sign-in and employee provisioning can follow.

## What Changes

- Allow a trusted host operator to create exactly one first administrator, replace a lost link or correct an email before activation through three interactive commands.
- Display the activation link once to the authorized operator for delivery through a trusted channel. The link expires after 24 hours. Never generate or assign a default password.
- Let the recipient check a single-use link and set the first password on a Russian GRID page. Handle concurrent redemption, expiry and uncertain network outcomes without creating a session.
- Protect activation with separate request limits, local password checks, scheduled token disposal and atomic audit records.
- Provide public GET /api/security/csrf for the static activation page. Protect both activation POST routes with a signed token bound to an anonymous browser context and an Origin check. No sign-in session is created.
- **BREAKING** Local application startup moves from anonymous loopback HTTP to trusted browser HTTPS and requires certificate and server configuration. Document migration and preserve the root page, same-origin API and independent Storybook.
- Local development supports activation on the development host using a trusted loopback HTTPS origin. Activation from another device requires a reachable trusted HTTPS origin. Production network configuration remains outside this change.
- Exclude registration, email delivery, sign-in, sessions, employees, reset, emergency recovery, role management and production proxy selection.

## Capabilities

### New Capabilities

- `admin-bootstrap` — authorize terminal operations and protect first provisioning and correction.
- `account-activation` — manage link lifetime, public requests, password setup and recovery from interrupted interactions.

### Modified Capabilities

- `audit-trail` — add independent attempt recording and the event contract for bootstrap and activation.
- `application-workspace` — add trusted local HTTPS and configured link origin requirements.

## Impact

Affects NestJS composition, the CLI, explicit PostgreSQL migrations and grants, shared contracts, Vite, React, browser tests, CI and setup instructions. Introduces local certificate tooling, scheduling, Argon2id support, local password data and a server-only rate key. Review dependencies and synthetic test isolation before rollout. Configure a separate server-only CSRF signing key.

The web client adopts feature modules, TanStack Router with Vite route generation, TanStack Query and TanStack Form under [ADR 0009](../../../docs/decisions/0009-frontend-module-architecture.md). Align browser tooling and enforce module boundaries with ESLint. Limit routing to the existing root and activation journeys.

[Decisions and design](design.md) trace [Explore 04.1–04.29](../../../docs/experiment.md#2026-12-19--change-04-explore). The Product Owner [approved the specification](../../../docs/experiment.md#2026-12-19--change-04-specification-approval) and [the frontend revision](../../../docs/experiment.md#change-04-frontend-architecture-approval) on 2026-12-19. Apply is in progress.
