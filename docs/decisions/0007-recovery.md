# 0007 | Backup and recovery

Accepted during Explore on 2026-12-16. Extends [0004](0004-delivery.md).

**Context.** The owner wants repeatable recovery exercises on a local Compose deployment. Losing a full day of reservations is undesirable.

**Decision.** Use encrypted logical PostgreSQL backups every six hours and before production migrations. Verify integrity, rotate automatically and rehearse isolated recovery weekly. See the [operating plan](../exploration/infrastructure.md).

**Alternatives.** Daily dumps allow a longer loss window. Continuous WAL archiving enables finer recovery points but adds operational complexity.

**Consequences.** Measure recovery time and actual backup age before claiming targets. Offline hosts can miss schedules. Separate volumes on one device share a failure domain. Independent storage is needed before real deployment. Restore requires role provisioning and session and token invalidation.
