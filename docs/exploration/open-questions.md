# Decision queue | Explore

These are pending questions. Resolve one decision at a time with the Product Owner. Carry answers into the relevant OpenSpec change when authorized.

## Next discussion

**Security.** What password policy and failed sign-in protections should apply? Then define safe link delivery, session rotation, precise revocation timing, idle timeout behavior during SSE traffic and local HTTPS for secure cookies. The [access model](../decisions/0002-access.md) is selected.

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
| Notifications | Define retention, grouping for bulk actions and how to measure the two-second SSE target. |
| Records | Determine retention for audit events, inactive accounts and booking history. Clarify access to historical schedules. |

## Architecture and verification

- Decide SSE reconnect and polling thresholds, conflict UX and handling of concurrent edits.
- Choose OpenAPI integration and contract drift checks. Define API errors and validation boundaries.
- Confirm database extensions, transaction boundaries and failure handling for audit and notification writes.
- Define log retention, redaction tests, metrics access and backup recovery objectives.
- Pin runtime and image versions, choose a reverse proxy, define migration and rollback procedures and CI triggers.
- Define representative data, workload mix, duration, coverage exclusions and measurement environment for [test targets](testing.md).
- Confirm supported browser versions, device coverage, accessibility criteria and visual approval workflow for [GRID](design-system.md).

## Before Propose

Review final MVP exclusions and proposed defaults with the owner. Decide whether GRID foundations deserve a separate change or belong in the first vertical slice. No change has been created. Approval to document discovery does not authorize implementation.
