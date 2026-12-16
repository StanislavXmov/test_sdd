# 0006 | Concurrent edits and bulk confirmation

Accepted during Explore on 2026-12-16.

**Context.** Editors and administrators can act on stale data. A room or account preview can change without changing the number of affected bookings.

**Decision.** Use optimistic version checks for rooms, accounts and bookings. Revalidate bulk previews at confirmation. Use database transactions for related state changes and independent database constraints for overlapping reservations.

**Alternatives.** Last-write-wins loses edits. Holding locks during interactive forms or preventing bookings during previews restricts other users for an unbounded interval.

**Consequences.** Preserve drafts on conflicts and require renewed confirmation for changed previews. Test concurrent updates, identical counts with different IDs and retry safety. Define transaction and event delivery details during design. See [scenarios 53.5–53.9](../exploration/edge-cases.md).
