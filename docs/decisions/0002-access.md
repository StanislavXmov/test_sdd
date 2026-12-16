# 0002 | Sessions and account activation

Accepted during Explore on 2026-12-16.

**Context.** Blocking must terminate access across devices. The MVP has no mail delivery service.

**Decision.** Share an origin for web and /api. Keep sessions in PostgreSQL. Administrators deliver single-use activation and recovery links. A server CLI creates the first administrator.

**Alternatives.** Redis adds a service. Self-contained JWTs require extra revocation handling. One-time links replace the earlier temporary password proposal. A public bootstrap wizard would expose an additional entry point.

**Consequences.** Verify session state on protected requests and account for open event streams. Guard link delivery, concurrent redemption and CLI bootstrap. Define the outstanding controls in the [decision queue](../exploration/open-questions.md).
