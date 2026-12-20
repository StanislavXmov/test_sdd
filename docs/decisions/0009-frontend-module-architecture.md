# 0009 | Frontend module architecture

**Status** Accepted on 2026-12-19. The Product Owner [approved F1–F8 and the revised Change 04 plan](../experiment.md#change-04-frontend-architecture-approval).

## Context

[ADR 0003](0003-browser.md) selects the browser stack. During [Change 04](../../openspec/changes/bootstrap-admin-account/proposal.md), the first activation component combined HTTP, credential handling, workflow decisions and rendering. The entry point handled both routing and readiness. We need clear ownership of these responsibilities and a way to test each independently.

## Decisions

1. **F1 · Feature ownership.** Under apps/web/src, app composes providers and the router, routes connects URLs to features, features owns capability-specific API calls, model and UI, and shared contains reusable infrastructure and GRID controls. Create directories only when needed. Keep main.tsx focused on startup.
2. **F2 · Routing.** Use TanStack Router file routes and Vite generation. Routes own parameter validation and composition. Keep link secrets out of router state and generated route data.
3. **F3 · Transport.** A typed shared Fetch wrapper handles same-origin requests, JSON, empty responses, timeout, cancellation and safe errors. Feature APIs select endpoints and validate status-specific responses with Zod from @rooms/contracts. Keep Russian presentation text in the feature. Transport never replays requests automatically.
4. **F4 · Server state.** Use one QueryClient per application instance. Features own keys, queries, mutations and invalidation. Choose retries by operation, with mutation retries disabled by default. Keep caches in memory. Handle CSRF proof, activation checks and password submission through local orchestration and typed HTTP calls outside Query. Exclude credentials from keys, variables, results and diagnostics.
5. **F5 · Forms.** Use TanStack Form for values, field errors and submission controls. Use shared Zod contracts for structural validation. Keep server policy authoritative. Preserve exact password input and keep strength feedback advisory.
6. **F6 · Local state.** Use useState for simple values, pure reducers for multi-step transitions, hooks for effects and scoped Context for shared values. Keep secrets out of reducer actions and state. Avoid duplicating form and query state.
7. **F7 · Imports.** Align @app, @features and @shared in TypeScript, Vite, Vitest and Storybook. Preserve workspace package names. Use relative imports within a feature. Consumers use its explicit index.ts exports. Import shared modules directly. Allow dependencies down the app → routes → features → shared hierarchy. Compose independent features in routes or app. Reject reverse edges, cross-feature imports and private access through aliases, relative paths or re-exports in ESLint.
8. **F8 · Tests.** Colocate *.test.ts and *.test.tsx unit and component tests. Keep web integration tests and reusable synthetic fixtures under apps/web/test. Give each isolated Query test its own client. Keep full API and PostgreSQL browser journeys in apps/api/test/e2e. Preserve the Storybook catalog, accessibility checks and approved GRID baselines. Exclude tests and stories from production output. Follow the [scenario evidence plan](../exploration/testing.md).

## Alternatives and consequences

Global technical folders scatter feature changes. Full Feature-Sliced Design adds more layers than the current two routes need. Manual route registration avoids generation but requires maintaining the route tree. Generated routes require a reliable clean-checkout typecheck and independent Storybook startup.

Axios or Ky would supply transport utilities at the cost of another dependency. Using Query for credential submission would require additional safeguards against retaining or replaying sensitive input. The exception requires explicit pending, cancellation and recovery handling. Client-side password policy could obscure an expired link. Zustand and XState add dependencies for state already scoped to a single feature.

A single root alias simplifies configuration. Convention-only boundaries depend on review. Layer aliases and enforcement require tooling parity and negative import tests. Centralizing every test would separate small tests from their subjects. Keeping full journeys inside one feature would obscure their shared ownership.
