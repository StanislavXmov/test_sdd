# 0001 | Application boundaries

Accepted during Explore on 2026-12-16.

**Context.** One team needs coordinated API and UI changes and transactional scheduling constraints.

**Decision.** Use a TypeScript pnpm workspace with Turborepo, React and Vite, a NestJS modular monolith, REST, shared Zod contracts and OpenAPI. Use PostgreSQL with Drizzle ORM, node-postgres and reviewed Drizzle Kit and SQL migrations.

**Alternatives.** Next.js would simplify deployment. ASP.NET Core would add another language. Plain workspaces would reduce configuration. Prisma and TypeORM were considered for data access.

**Consequences.** Independent builds share schemas. Maintain cache inputs, check generated API documentation for drift and test native range constraints against PostgreSQL. See [architecture](../exploration/architecture.md).
