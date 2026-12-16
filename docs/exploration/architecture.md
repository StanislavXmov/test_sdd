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

## Verification implications

Proposed checks include shared schema tests, API authorization and redaction tests, migration and concurrency tests, browser journeys and Storybook visual comparisons. Exclude stateful database and load tests from cache reuse when collecting fresh evidence. Tool choices, deployment and performance test conditions remain open.
