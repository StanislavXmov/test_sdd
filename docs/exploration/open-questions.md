# Remaining decisions | Explore checkpoint 4

[D1–D5 and the MVP boundary](mvp-audit.md) are settled. Address the following questions during the relevant [roadmap steps](roadmap.md). These are pending acceptance details.

| Step | Question |
|---|---|
| 10 | How should a retry after a lost creation response recover the original result without duplicating a booking? |
| 11 | How should a cancellation submitted at the transition to In Progress be resolved and reported using server time? |
| 16 | What happens to sessions and the old password between ordinary reset issuance and redemption? D1 governs emergency recovery only. |
| 21 | May an administrator block their own account when another active administrator exists? |
| 19 | Which room metadata changes, including name and location, require organizer notifications? |
| 13 | How is the inclusive one-year history cutoff calculated in Moscow, including leap days? |
| 23–24 | Which dataset, request mix, duration and measurement conditions determine performance acceptance? |

## Design details by step

- 01–02. Pin tools and images, define CI thresholds, local HTTPS, OpenAPI integration and drift checks, error formats, GRID review and browser matrix.
- 04–06, 16–17 and 21. Extend [audit redaction checks](../verification/establish-audit-trail.md) to actual link formats and callers. Define shared-office IP limits, activity signaling and privileged confirmation for unblock and link reissue.
- 10–15 and 18–21. Verify database extension support, transaction boundaries, event guarantees, stale slot UX, SSE recovery thresholds, missed events and two-second measurement conditions.
- 23–24. Select a proxy, restrict metrics access, define rollback and isolated recovery evidence. Record coverage exclusions as each test suite is introduced.
