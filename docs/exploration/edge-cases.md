# Booking and account scenarios | Explore checkpoint 4

This index preserves the owner's fourteen decisions for the MVP audit. Use [product policies](product.md) and [security decisions](security.md) alongside these scenarios. Apply [D1–D5](mvp-audit.md) alongside these decisions, especially for recovery, blocked recipients, equipment edits, field visibility and bulk confirmation. The examples below have not been executed.

## Time and availability

| Step | Decision | Example or consequence |
|---|---|---|
| 53.1 | Today plus the next 30 calendar days, inclusive, in Moscow | On 16 December 2026 the final date is 15 January 2027 through 20:00. Weekends count toward the horizon. Recompute at local midnight. |
| 53.2 | Round server time up to an allowed quarter hour at submission | 10:00:00 permits 10:00. At 10:00:01 the earliest is 10:15. After Friday 19:45 the next start is Monday 08:00. If the slot elapsed, retain the form and suggest an alternative without silently moving it. |
| 53.3 | Finish immediately and preserve planned start, planned end, actual end and initiator | Confirm the action. A 10:00–11:00 meeting finished at 10:07 becomes Completed immediately. The next start is 10:15. Minimum duration applies to planning. Audit and notify as applicable, refresh via SSE and prohibit reopening. |
| 53.4 | Keep an active meeting when its organizer is blocked | Revoke access immediately, cancel future reservations and retain history. The meeting ends as scheduled unless an administrator finishes it separately. Unblocking restores no bookings. |

## Resource changes and conflicts

### 53.5. Capacity

A reduction cannot invalidate any active or scheduled booking. Show conflicts and require resolution first. Completed and cancelled bookings do not block changes. Recheck on save. Capacity must be at least one. An increase needs no conflict resolution.

### 53.6. Equipment

Store optional required equipment per booking. Prefill from search filters and allow editing. Only available equipment can be selected. Removing required equipment preserves reservations and notifies affected organizers. Additions leave bookings unchanged. Transfers must satisfy saved requirements. This expands the original filter-only scope.

### 53.7. Destructive operation preview

Before room deactivation or account blocking, show affected bookings and current meeting information. Recheck identities and material changes at confirmation, including replacements with an unchanged count. If changed, retain the reason and internal comment, refresh the preview and require confirmation again. A newly active meeting prevents room deactivation. Account blocking follows 53.4.

Apply the operation and related cancellations atomically. Roll back failures and prevent duplicate notifications on retries. Audit each affected booking.

### 53.8. Administrator rescheduling

For another organizer's Scheduled booking, an administrator may change date, start or room while preserving duration. Derive the end time. Check room capacity, required equipment, hours and both room and organizer conflicts. Require a reason. Notify the organizer with old and new details. The organizer may subsequently edit duration. Early termination is a separate action.

### 53.9. Concurrent edits

Version bookings, rooms and user accounts. Atomically reject stale writes with HTTP 409. Preserve unsaved input, expose authorized changes and allow review before retry. SSE cannot overwrite drafts. Cancelled and completed bookings remain read-only. Notification and audit rows are outside this version policy.

## Notifications and history

### 53.10. Grouped notifications

Group bulk cancellations and equipment changes per operation and recipient. One affected meeting uses an ordinary notification. Multiple meetings produce one unread item with an expandable list of that recipient's affected bookings. Recheck access on expansion. Audit individually and suppress duplicate delivery on retry.

### 53.11. Historical visibility

The read-only calendar shows one year of history. Peers see only anonymous occupied intervals through actual end. Hide cancellations from the shared calendar. Organizers see planned and actual times, own details and cancellation reasons. Administrators can inspect full retained records. My bookings separates scheduled, current, completed and cancelled items with date and room filters, title search, sorting and pagination. Duplicating a past booking is deferred.

## Account transitions

### 53.12. Unblocking

Require administrator confirmation and an audited reason. Keep role, history and notifications. Move previously activated users from Blocked to Pending Password Reset. Require a new password through a one-hour link before access. Support reissue on expiry. Never-activated accounts resume initial activation instead. No old session or cancelled booking returns.

### 53.13. Emergency administrator recovery

An authorized server operator can initiate recovery only for an existing active administrator. Never promote employees or bypass administrative blocks. Revoke all sessions, issue a one-hour single-use link and allow reissue if it expires. Audit the operation without logging the link. No permanent recovery password, hidden account or mandatory second administrator. Initial provisioning remains separate.

### 53.14. Role changes

Require an active target, a reason and a password check within five minutes. Prevent self-changes and concurrent demotions that leave no active administrator. Revoke all target sessions and unused recovery links. Preserve bookings and the actor's historical role in audit records. Notify the user of old and new roles and reason. The existing password permits fresh sign-in under the new role.
