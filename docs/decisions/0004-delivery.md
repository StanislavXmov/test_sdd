# 0004 | Delivery and verification

Accepted during Explore on 2026-12-16.

**Context.** The experiment needs reproducible evidence for requirement changes without operating a remote production environment.

**Decision.** Use GitHub Flow with OpenSpec, GitHub Actions and scenario-level test traceability. Run local application processes with containerized PostgreSQL during development. Rehearse a production Compose stack locally. Use structured Pino logs and Prometheus-compatible metrics.

**Alternatives.** Full development containers increase local setup work. Hosted infrastructure and a dedicated monitoring stack introduce operational costs. Local-only checks would omit independent CI evidence.

**Consequences.** Maintain parity across development, CI and Compose. Verify restore and release procedures separately. Local rehearsal does not demonstrate hosted availability. See [environments](../exploration/infrastructure.md) and [testing](../exploration/testing.md).
