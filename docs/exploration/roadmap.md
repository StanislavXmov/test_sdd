# MVP roadmap | Explore checkpoint 4

The Product Owner approved this sequence on 2026-12-16. Roadmap approval alone grants no permission to propose or implement changes. See [current authorization](../../PROJECT_STATUS.md), [scope and decisions](mvp-audit.md), [design queue](open-questions.md) and [ADRs](../decisions/README.md).

Proceed in order with one active change at a time. Dependencies identify direct prerequisites. Step 21 follows 20 to reuse experience with bulk confirmation without mandating a shared component. Obtain owner agreement before changing the decomposition.

For each step, prepare the proposal, design, spec deltas and tasks together. Link applicable ADRs, move agreed behavior into scenarios and replace overlapping notes with references. Obtain explicit specification approval before implementation. Include relevant UI, API, persistence, security and automated checks in each increment. Record [scenario evidence](testing.md) and [experiment observations](../experiment.md) per change. Follow the [Git workflow](git-workflow.md) with separate archive and Git approvals.

## I. Foundation and access

| Step | Change ID | Depends on | Acceptance outcome |
|---|---|---|---|
| 01 | `initialize-application-workspace` | — | Start web, API and PostgreSQL, run migrations, builds and baseline CI checks. |
| 02 | `establish-grid-foundations` | 01 | Review GRID tokens, core controls and Cyrillic samples in Storybook. |
| 03 | `establish-audit-trail` | 01 | Persist protected audit events and verify redaction of secrets and meeting content. |
| 04 | `bootstrap-admin-account` | 02, 03 | Provision the first administrator once via CLI and redeem a single-use activation link. |
| 05 | `authenticate-user-sessions` | 04 | Verify sign-in, logout, expiry, throttling, CSRF and server-side authorization. |
| 06 | `provision-employee-accounts` | 05 | An administrator creates an employee who activates the account and signs in. |

## II. Core booking

| Step | Change ID | Depends on | Acceptance outcome |
|---|---|---|---|
| 07 | `create-meeting-rooms` | 05 | Create rooms with capacity and equipment and reject invalid input. |
| 08 | `view-daily-room-schedule` | 07 | Render one Moscow day across rooms with viewer-specific fields. |
| 09 | `search-available-rooms` | 08 | Filter available rooms by interval, capacity and equipment. |
| 10 | `create-room-bookings` | 06, 09 | Enforce scheduling rules and prevent concurrent room and organizer conflicts in PostgreSQL. |

**Milestone A — Core Booking.** Two employees can use the booking flow. Recheck calendar and search with persisted bookings. Prove single-winner races for a room and separately for an organizer.

## III. Booking lifecycle and live updates

| Step | Change ID | Depends on | Acceptance outcome |
|---|---|---|---|
| 11 | `manage-own-bookings` | 10 | View, edit and cancel own bookings, preserving drafts on HTTP 409. |
| 12 | `complete-bookings-early` | 11 | Record actual end and initiator, release occupancy and enforce the next valid start. |
| 13 | `expose-booking-history` | 12 | Filter and paginate personal history and show anonymous historical occupancy to peers. |
| 14 | `deliver-in-app-notifications` | 06, 10 | Persist recipient-specific groups, verify isolation, unread counts and read actions. |
| 15 | `synchronize-live-updates` | 11, 14 | Refetch via SSE, recover missed updates, fall back to polling and preserve drafts on refresh. |

## IV. Corporate administration

| Step | Change ID | Depends on | Acceptance outcome |
|---|---|---|---|
| 16 | `manage-password-recovery` | 05, 06 | Change passwords and verify ordinary and emergency recovery, expiry and reissue under D1. |
| 17 | `manage-account-roles` | 14, 16 | Revoke access after role changes and protect the last active administrator under concurrent requests. |
| 18 | `administer-room-bookings` | 12, 14 | Move, reschedule, cancel or finish another user's meeting with reason, notification and audit. |
| 19 | `update-room-properties` | 14, 18 | Prevent capacity violations and handle equipment loss and restoration under D3. |
| 20 | `deactivate-meeting-rooms` | 19 | Revalidate previews, cancel atomically and verify reactivation restores no bookings. |
| 21 | `block-and-unblock-accounts` | 16, 17, 20 | Revoke access, preserve ongoing meetings and unread notices, and verify safe reactivation. |
| 22 | `browse-administrative-audit` | 03, 21 | Restrict and filter audit entries by period, actor, event and object under D4. |

**Milestone B — Functional MVP.** Employee and administrative journeys work together, including revocation, event privacy, audit and retry-safe grouped notifications.

## V. Operational readiness

| Step | Change ID | Depends on | Acceptance outcome |
|---|---|---|---|
| 23 | `rehearse-production-deployment` | 22 | Verify local Compose, HTTPS, metrics, technical cleanup, rotation, migrations, restart and rollback. |
| 24 | `verify-backup-and-recovery` | 23 | Verify encrypted backups, isolated restore, session and token invalidation, backup age and recovery time. |

**Milestone C — Release Readiness.** Run final regression, security, accessibility, responsive layout and k6 checks alongside deployment and recovery evidence. Compare observed results with the [product targets](product.md), [test plan](testing.md) and [recovery objectives](infrastructure.md). Report gaps and skipped checks in the acceptance report. A local rehearsal does not demonstrate hosted availability.
