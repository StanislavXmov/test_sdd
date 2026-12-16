# 0003 | Browser state and live updates

Accepted during Explore on 2026-12-16.

**Context.** The daily view, search and forms share live room data. GRID exists only in Figma.

**Decision.** Adopt GRID incrementally in Storybook with shadcn/ui on Base UI and Tailwind CSS. Use TanStack Router, Query and Form with Zod and local React state. Deliver invalidations through SSE and refresh through REST.

**Alternatives.** A complete UI library would delay the first booking flow. A global client store adds synchronization work. Polling alone delays updates and WebSocket adds a bidirectional protocol for one-way events.

**Consequences.** Test reconnects, fallback polling, event privacy and stale forms. Review new timeline components against [GRID](../exploration/design-system.md).
