# Decision queue | Explore

These are pending questions. Resolve one decision at a time with the Product Owner. Carry answers into the relevant OpenSpec change when authorized.

## Next discussion

**Authentication and sessions.** Will the browser and API share an origin in production? This affects cookie scope, cross-origin requests and deployment. Compare server-managed sessions and tokens against immediate revocation on account blocking. Define session lifetime, first administrator provisioning, temporary password delivery and recovery before implementation.

## Product boundaries to clarify

| Topic | Decision or example |
|---|---|
| Horizon | Does 30 days include today, end at the same local time 30 days later or include the entire final date? Which booking endpoint determines eligibility? |
| Start time | At exactly 10:00, can a user still book 10:00? Define the authoritative clock and rounding rule. |
| Early finish | A 10:00–11:00 meeting ends at 10:07. When can the next booking start? Preserve planned and actual times and clarify the minimum duration rule. |
| Account blocking | What happens to a meeting already underway when its organizer is blocked? How should cancellations be communicated to a blocked user? |
| Room changes | What happens when capacity drops below the participant count of an existing booking? If the affected booking count changes after preview, should deactivation require confirmation again? |
| Administrative changes | Can administrators change duration or only shift the interval? Must a replacement room retain the original equipment? |
| Privacy | Which reason fields can appear in notifications and audit entries? Define safe redaction for free text and failed login identifiers. |
| Notifications | Decide refresh latency, retention and whether bulk actions create per-booking or grouped notifications. |
| Records | Determine retention for audit events, inactive accounts and booking history. Clarify access to historical schedules. |

## Architecture and verification

- Select frontend state management, data fetching, form handling, calendar refresh and stale-view conflict behavior.
- Choose OpenAPI integration and contract drift checks. Define API errors and validation boundaries.
- Confirm database extensions, transaction boundaries and failure handling for audit and notification writes.
- Agree on security controls, logging, monitoring, backups and restoration expectations.
- Select runtime versions, Docker setup, CI/CD, deployment topology, migration process and rollback strategy.
- Select test tools, representative dataset, workload mix, duration and measurement environment for [performance targets](product.md).
- Confirm supported browser versions, device coverage, accessibility criteria and visual approval workflow for [GRID](design-system.md).

## Before Propose

Review final MVP exclusions and proposed defaults with the owner. Decide whether GRID foundations deserve a separate change or belong in the first vertical slice. No change has been created. Approval to document discovery does not authorize implementation.
