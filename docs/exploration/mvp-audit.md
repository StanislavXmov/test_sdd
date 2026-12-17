# Final MVP audit | Explore checkpoint 4

On 2026-12-16 the Product Owner approved D1–D5 individually, the MVP boundary and milestones A–C. The [roadmap](roadmap.md) defines delivery order. Formal OpenSpec scenarios and implementation approval remain pending.

## Scope

- **A — Core Booking.** One company, employees and administrators, activation, sessions, provisioning, room creation, daily schedule, search and conflict-free booking. Introduce GRID, authorization, security checks and audit with the first relevant increments.
- **B — Functional MVP.** Complete the booking lifecycle, personal and shared history, profile and password management, recovery, role changes, room and account administration, bulk operations, notifications, SSE with fallback polling and audit browsing.
- **C — Release Readiness.** Verify security, accessibility, adaptive layouts, load, traceability, local deployment, technical cleanup, backups and recovery with synthetic data.

The [product baseline](product.md) lists deferred features, including recurring bookings and external calendar integration. The one-year shared history window is independent of [retention targets](security.md). Automated disposal of business records remains deferred. Technical cleanup and backup rotation remain in scope. Performance, coverage and recovery objectives require measurements.

## Approved cross-policy decisions

### D1. Emergency administrator recovery

Keep the existing administrator Active, revoke every session and disable the old password immediately. An authorized server operator can reissue a one-hour link via CLI after expiry. Only the replacement password allows fresh sign-in. Preserve last-administrator protection. This exception is specific to emergency recovery.

### D2. Blocked organizer

Create unread cancellation notices during blocking despite access revocation. Group multiple cancellations per operation and recipient. Show the notices after unblocking and successful authentication. Cancelled bookings stay cancelled.

### D3. Missing required equipment

Keep the booking and notify the organizer. Show a warning until the mismatch clears, including automatic removal when equipment returns. Subject to normal lifecycle permissions, allow title and description edits, participant changes within capacity and cancellation. Revalidate equipment on date, time, room or equipment requirement changes. The resulting requirements must be met.

### D4. Visibility and administrative reasons

Only the organizer and administrators can see required equipment. Preserve anonymous historical occupancy for peers. For administrative actions affecting a user, require an explanation visible to that user and administrators. An optional internal comment is available only to administrators through audit. Exclude secrets from both fields. Apply field restrictions across API, UI, notifications and live updates.

### D5. Bulk confirmation

For room deactivation and account blocking, recheck the affected booking IDs, status, date, time, room and organizer at confirmation. Any change to these requires a refreshed preview and renewed confirmation, even with an unchanged count. Changes only to title, description, participant count or required equipment do not require renewed confirmation. Preserve the reason and internal comment. Keep independent target version checks and atomic execution.

If a meeting starts during review, prevent room deactivation until it ends. For account blocking, refresh the preview and obtain confirmation again. Preserve the ongoing meeting and cancel future bookings only. Apply [53.7 and 53.10](edge-cases.md) for rollback, audit and retry safety.

## Remaining work

Resolve the [seven acceptance questions](open-questions.md) in the relevant proposals. The approved [architecture decisions](../decisions/README.md) remain applicable. No application behavior has been verified.
