# 0008 | Backend module architecture

**Status** Accepted on 2026-12-18 for [Change 03](../../openspec/changes/archive/2026-12-18-establish-audit-trail/proposal.md). The Product Owner approved the five decisions below and the revised plan.

## Context

[ADR 0001](0001-application.md) establishes a NestJS modular monolith. At revision `42c4df4`, health checks also assemble the entire application. The audit writer combines SQL with transaction control. Tests import compiled files directly. The next administrative CLI needs a stable way to use audit without starting an HTTP server.

## Decision

1. **Group by feature.** Put each capability under `apps/api/src/modules/<feature>/`. Use NestJS modules and dependency injection to compose providers. Controllers handle HTTP, services and writers coordinate operations, and repositories execute SQL. Keep pure validation and transformation functions independent of NestJS. Introduce files only when they have a responsibility.
2. **Organize tests by scope.** Colocate TypeScript unit tests as `*.spec.ts`. Put database and service integration tests under `apps/api/test/integration/`, complete user journeys under `test/e2e/` and reusable synthetic data under `test/fixtures/`. Type-check tests separately from production emission. Keep test files and fixtures out of build output.
3. **Use predictable imports.** Use direct relative imports within a feature. Use aliases across features and for shared infrastructure. Retain `@rooms/*` workspace imports. An importing feature can use `@modules/audit`. Code inside audit imports its own files directly.
4. **Control public access.** Each feature declares explicit exports in `index.ts`. Keep NestJS provider exports consistent with that surface. Use ESLint errors to reject access to another feature's internals through aliases or relative paths, including re-exports. Run the existing lint gate in local verification and CI.
5. **Separate shared code.** Use `src/common/` for reusable application helpers without business rules and `src/infrastructure/` for configuration, database access and technical integrations. Keep business policy in its owning feature. Keep the application composition root in `app.module.ts` and process startup in `main.ts`. Create no empty directories.

## Alternatives considered

A flat source directory requires fewer imports but leaves ownership implicit. Global folders by technical layer scatter a single feature across the application. Mandatory domain and adapter layers introduce extra interfaces for small features such as health. A single shared folder obscures dependencies on external systems. Keeping every test outside the source tree separates unit tests from their subjects. Unrestricted deep imports make internal moves costly. Review alone cannot reliably detect boundary violations.

## Consequences

Consumers depend on a small public surface. Internal refactors can preserve that surface. The team must maintain alias resolution for development, tests and compiled Node execution and guard against cycles through public entry points. Static checks cover source imports. Runtime dependency wiring still needs integration tests. See the [migration and verification plan](../../openspec/changes/archive/2026-12-18-establish-audit-trail/design.md#backend-module-refactor).
