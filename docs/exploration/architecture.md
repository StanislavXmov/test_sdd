# Architecture decisions | Explore

The following selections guide planning. No application packages are installed or approved for implementation. See [product context](product.md) and [unresolved decisions](open-questions.md).

| Owner selection | Reason and trade-off |
|---|---|
| React, Vite and TypeScript with NestJS REST API | Separate browser and server builds enable isolated tests and a shared language. Unlike a single Next.js deployment, this requires an explicit API boundary. ASP.NET Core would introduce a second toolchain. |
| Modular monolith on PostgreSQL | One backend keeps related writes within a database transaction. Enforce module boundaries in code. The projected load gives no current reason to split services. |
| pnpm Workspaces and Turborepo | One repository keeps changes to API, UI and specs together. The owner chose task orchestration and caching over plain workspaces. Define cache inputs and outputs carefully. |
| Drizzle ORM, Drizzle Kit, node-postgres and SQL migrations | TypeScript schema and explicit SQL suit PostgreSQL range constraints. Review custom SQL alongside generated migrations. Avoid automatic schema synchronization at startup. |
| Zod, shared contracts and OpenAPI | Share runtime schemas and inferred types across clients and server. An adapter and contract checks will be needed to keep published API documentation aligned. |
| GRID, shadcn/ui on Base UI, Tailwind CSS and Storybook | Incremental adoption limits the initial component inventory. See [design system](design-system.md). |

## Proposed boundaries

- `apps/web` owns the React application, local UI components and Storybook.
- `apps/api` owns authentication, users, rooms, bookings, notifications and audit modules, persistence and migrations.
- `packages/contracts` owns transport schemas and inferred types. Keep database models, secrets and server authorization logic outside this package.
- Shared lint and TypeScript configuration packages are candidates when duplication appears. Keep the existing Windows OpenSpec bootstrap in `.tools` separate from the application workspace.

Validate untrusted requests on the server. Use Zod for data shape and local constraints. NestJS enforces permissions, calendar rules, room availability and capacity. Limit response fields by viewer before serialization. Document REST operations and errors through OpenAPI. Decide how to test the generated contract before implementation.

## Proposed consistency design

Use half-open timestamp ranges for bookings. Evaluate PostgreSQL exclusion constraints with GiST on room plus interval and organizer plus interval. Confirm operator support and extension permissions for the chosen identifier types. Use reviewed SQL migrations and test against real PostgreSQL.

Cancellation must release availability while preserving history. Early completion needs an explicit effective end policy. Do not rely on a background status update or an availability pre-check alone to prevent races. Test concurrent creation, rescheduling, room deactivation and account blocking. Plan transaction boundaries for cancellations, notifications and audit records before Apply.

## Browser, API and sessions

Serve the web client and /api on the same origin. Use PostgreSQL-backed sessions and an opaque random session ID in an HttpOnly, Secure, SameSite=Lax cookie. Check CSRF tokens and Origin on state changes. Working limits are 30 minutes idle and 12 hours absolute. Allow concurrent sessions. Logout revokes the current session. Blocking or resetting a password revokes all sessions. Enforce revocation on the server even when the client misses an event. See [access decision](../decisions/0002-access.md).

## Frontend data flow

TanStack Router owns typed file routes and validated search parameters for dates, filters and pagination. TanStack Query owns server state. Use React state and context for local UI, TanStack Form with shared Zod schemas for inputs. Keep secrets out of persisted filters. Apply authorization at the API boundary regardless of client route guards.

REST carries reads and writes. One SSE connection per active tab signals booking, room, notification and session changes. Authorize event delivery and omit confidential payloads. Invalidate affected queries, reconnect automatically and refetch after reconnection. Fall back to polling during prolonged outages. The healthy-connection update target is two seconds, pending measurement criteria. See [browser decision](../decisions/0003-browser.md).

## Verification implications

See [verification strategy](testing.md) and [deployment and observability](infrastructure.md). Run stateful and load tests without reusing cached results when collecting fresh evidence.
