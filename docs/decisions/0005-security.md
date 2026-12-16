# 0005 | Authorization and privileged actions

Accepted during Explore on 2026-12-16. Extends [0002](0002-access.md).

**Context.** Two users with the same role may see different fields or perform different actions on the same booking. Live updates also cross this boundary.

**Decision.** Combine role checks with ownership, resource state and field policies. Enforce them server-side across REST and SSE. Require recent password verification for critical changes and revoke affected sessions on role changes. Count explicit user activity for idle expiry.

**Alternatives.** Pure role checks leave object decisions scattered. Dynamic attribute rules add administration beyond current scope. Background traffic would keep unattended sessions alive.

**Consequences.** Test both allowed and denied paths, field redaction, idle streams and last-administrator races. Keep credential and privacy rules in the [security notes](../exploration/security.md) until captured in OpenSpec.
