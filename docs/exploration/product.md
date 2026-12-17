# Meeting room booking | Product discovery

Explore checkpoint 4, 2026-12-16. Read the [fourteen boundary decisions](edge-cases.md) and [security policies](security.md) with this overview. The owner selected these directions. The owner approved the [MVP audit](mvp-audit.md). Formal change approvals are pending.

## Users and outcome

Employees of one company need to find a suitable room, reserve it without conflicts and learn when a booking changes. Administrators also manage accounts, rooms and exceptional booking changes. Both roles follow the same booking limits.

The home page shows one day across rooms. Users can select a free slot or search by date, time, capacity and equipment. Other destinations are My bookings, Notifications, Profile and the administrator area for rooms, users, bookings and audit. See [GRID and responsive behavior](design-system.md).

## Rooms and bookings

- A room has a name, capacity, floor, location, Active or Inactive status, optional description and equipment. The proposed fixed list covers TV, projector, whiteboard, video conferencing, HDMI, USB-C and conference phone.
- A booking records title, optional description, room, date, start, end and participant count. The system assigns organizer, creation time and status. Count cannot exceed capacity. Required equipment is optional and can be prefilled from search. Preserve it when moving rooms.
- The organizer and administrators see full details. Other employees see room, date, time and organizer with a busy indicator. Omit title, description and participant count from their API responses as well as the UI. Apply [D4](mvp-audit.md) to equipment requirements and administrative reasons.

## Scheduling rules

Use Europe/Moscow for everyone, independent of device settings. Store instants in UTC. Display Russian UI, DD.MM.YYYY dates and 24-hour time. Weeks start on Monday. Public holidays receive no special treatment.

| Constraint | Selected policy |
|---|---|
| Hours | Monday through Friday, 08:00 to 20:00 |
| Start and end | Quarter-hour boundaries, no bookings in the past |
| Duration | 15 minutes through 4 hours |
| Horizon | Today plus the next 30 calendar days, inclusive, recalculated at Moscow midnight |
| Daily count | No separate cap |
| Conflicts | No overlapping reservations for a room or organizer, including across rooms |

For an existing 10:00–11:00 reservation, 09:00–10:00 and 11:00–12:00 fit. 09:45–10:15, 10:15–10:45 and 10:00–11:00 conflict. Cancellation releases the slot.

## Lifecycle and permissions

| State | Organizer actions | Additional administrator actions on another person's booking |
|---|---|---|
| Scheduled | View, edit, cancel | View, reschedule, move to another suitable free room, cancel |
| In Progress | View, finish early | View, finish early |
| Completed | View | View |
| Cancelled | View | View |

Scheduled meetings enter In Progress at start and Completed at end or early finish. Cancelling a scheduled meeting makes it Cancelled. Keep history and prohibit physical deletion. Administrators cannot change another organizer's title or description, book on their behalf or bypass scheduling limits. Changing another person's booking requires a reason, notification and audit entry. An administrator moving another person's meeting preserves its duration. Peers see only anonymous occupancy in the historical calendar.

## Administrative workflows

- **Rooms.** Administrators create, edit, deactivate and reactivate rooms. Block deactivation during a meeting. Otherwise preview the affected count, require a reason and confirmation, deactivate and cancel future bookings. Notify affected organizers. Reject new bookings while inactive. Reactivation never restores cancelled bookings. Retain the room record.
- **Accounts.** Administrators provision employees with first name, last name, unique email, role, status and creation time. No public registration. Users can change their own password. Blocking revokes all sessions and cancels future bookings. Keep account history. Protect the last active administrator against blocking and demotion.
- **Activation and recovery.** The administrator delivers a single-use link through a trusted channel. First activation allows 24 hours. Recovery allows one hour. Reissue replaces the previous link. Require a new password after unblocking previously active users.
- **First administrator.** A server CLI provisions the first administrator only when none exists. Audit creation, prevent duplicate accounts and support link reissue before initial activation. No default credentials. A separate emergency CLI process recovers access for an existing active administrator.
- **Notifications.** Persist in-app notifications for changes by others, including administrative cancellations, room deactivation and rescheduling. Show the reason, changes, unread count and individual and bulk mark-as-read controls. Fetch on load and refresh via SSE, with polling as fallback. Suppress self-notifications. Group multiple affected meetings per recipient and operation into one expandable item.
- **Audit.** Administrators can filter by period, actor, event and object. Record account creation, blocking, role changes, password resets, room management, booking creation, edits, cancellations, early finishes, automated actions and login successes and failures. Capture timestamp, actor, action, object type and ID, outcome and relevant before/after values and reason where applicable. Exclude secrets, tokens, passwords, meeting titles and descriptions. No editing or deletion through the application.

## Performance targets for review

Size for 1,000 employees, 100 concurrent users, 50 rooms and 500 bookings per day. The following proposed API response budgets have yet to be measured.

| Operation | p95 |
|---|---:|
| Daily calendar, audit page | 1,000 ms |
| Room search, booking creation or update | 500 ms |
| Fetch notifications | 300 ms |

Concurrency test candidate — 100 eligible distinct organizers simultaneously request the same free room and interval. Expect one persisted booking, one success and 99 conflicts. Verify the organizer constraint separately across different rooms.

## Deferred from the working MVP

Multi-company support, payments, SSO, named invitations, attendance confirmation, configurable booking policies, scheduled room closures, photos, floor maps, weekly and monthly schedules, drag-and-drop, email, push, reminders, audit export and offline access. Recurring bookings and external calendar integrations, including Outlook and Google Calendar, are also deferred. Automated disposal of business records is also deferred. Technical cleanup and backup rotation remain in scope.
