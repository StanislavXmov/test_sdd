# Remaining decisions | Explore checkpoint 3

Use the [scenario index](edge-cases.md) and [security baseline](security.md) as the current discovery record. Do not reopen settled choices. Present a short risk-ranked review to the owner before finalizing MVP scope.

## Cross-policy questions for the MVP audit

1. **Last administrator.** Emergency recovery targets active administrators and supports reissue. If a pending reset changes account status, how can the last administrator obtain a replacement link? Check the active-admin invariant during recovery and role changes.
2. **Blocked organizer.** Future reservations are cancelled and access is revoked. Should cancellation notifications wait in the inbox for eventual reactivation? No email delivery was selected.
3. **Equipment removal.** Existing bookings survive equipment loss. Decide whether editing only the title may preserve unmet requirements and how to communicate the mismatch. Transfers must still satisfy saved requirements.
4. **Visibility.** Decide whether required equipment is visible to peers and which reason fields are safe in notifications and audit entries. Separate the one-year history window from deferred business-data cleanup.
5. **Preview changes.** Specify which edits require renewed bulk confirmation. Confirm the behavior if a booking starts during account-block or room-deactivation confirmation.

## Defer detailed choices to relevant change designs

- Define IP throttling for shared office addresses, privileged confirmation for unblock and link reissue, session activity signaling, local HTTPS and log redaction tests.
- Specify SSE recovery thresholds, stale slot UX, two-second measurement conditions and handling of missed events.
- Select OpenAPI integration and drift checks, error formats, database extensions, transactions and event delivery guarantees.
- Pin tool and image versions, choose a proxy, restrict metrics access, define CI severity gates, rollback and isolated recovery evidence.
- Set test workload, coverage exclusions, browser matrix and GRID approval workflow. Decide whether GRID foundations belong in the first vertical slice.

## Exit from Explore

Review inclusions, exclusions and risks with the owner. Then propose an ordered roadmap with dependencies and acceptance boundaries. Keep change creation, implementation and archive approvals separate.
