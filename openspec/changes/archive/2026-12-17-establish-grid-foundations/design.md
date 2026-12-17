# Design

## Context

[Roadmap step 02](../../../../docs/exploration/roadmap.md) follows the [workspace](../../../specs/application-workspace/spec.md) and [health](../../../specs/service-health/spec.md) contracts. The current [React shell](../../../../apps/web/src/main.tsx) loads readiness once. Its global stylesheet hardcodes colors, sizes and element selectors. [Chromium smoke coverage](../../../../apps/web/smoke.mjs) depends on the existing heading and ready message. Keep both contracts unchanged.

## Goals / Non-Goals

**Goals:** Make the same theme observable in Vite and Storybook. Exercise the minimum controls needed for later account forms, with repeatable Russian text, accessibility and visual checks.

**Non-Goals:** No working account form, validation policy, TanStack migration, calendar, dark theme, full component inventory, standalone UI package, hosted Storybook or edits to Figma.

## Decisions

### 1. Treat GRID as a reviewed input

Inspected [GRID](https://www.figma.com/design/IDDsJhuvkGe3ysw5n0ESjM/GRID?node-id=0-1) on 2026-12-17. Use the following snapshot in the initial mapping review. A live Figma dependency would make builds depend on editor access.

| Primitive | Value | Semantic aliases |
|---|---|---|
| white | #FFFFFF | canvas, inverse |
| ink | #101010 | ink |
| orange | #FF4F24 | accent |
| orange-deep | #C52F0D | accent-hover |
| gray-50 | #F5F5F3 | surface |
| gray-100 | #E9E9E7 | surface-strong |
| gray-300 | #C6C6C2 | line |
| gray-500 | #72726F | disabled |
| gray-700 | #555551 | muted |
| orange-50 | #FFF0EA | accent-soft |
| red | #B52D22 | danger |
| green | #246746 | success |

Semantic names carry the `color/` prefix. Metrics in CSS pixels: space 0/2/4/8/12/16/24/32/48/64, radius control 0 and round 999, border default 1 and focus 2, size control-sm/md/lg 32/40/48 and icon 16. Use one CSS variable source with primitive references, semantic aliases and Tailwind mappings. Scope shell styles to avoid leaking global element selectors into previews. Give both entry points the same theme. Duplicated story palettes could hide drift.

### 2. Limit the component surface

Follow [ADR 0003](../../../../docs/decisions/0003-browser.md). Keep local shadcn/ui components backed by Base UI in apps/web. Keep story files outside the production import graph. A published package and all 46 sets would add maintenance before their use cases exist.

- [Button](https://www.figma.com/design/IDDsJhuvkGe3ysw5n0ESjM/GRID?node-id=2-222) primary MD uses a 40 px action inside a 48 px example frame. Default uses accent/ink. [Hover](https://www.figma.com/design/IDDsJhuvkGe3ysw5n0ESjM/GRID?node-id=2-201) uses ink/inverse despite the accent-hover alias. Disabled uses surface-strong/muted. Use minimum height to allow wrapping. Propose a visible offset 2 px ink focus outline and an accessible busy variant retaining the label. These are web adaptations. Use native button activation and block repeated calls during pending work.
- [Input / Field](https://www.figma.com/design/IDDsJhuvkGe3ysw5n0ESjM/GRID?node-id=2-282) uses a 40 px input surface with a label above and a hint or error below. Map default to canvas/line, focus to a 2 px accent border, error to danger and disabled to surface-strong. Reserve border space to prevent jumps. Use a stronger visible boundary if contrast checks fail and document the deviation. Keep focus distinct even during errors. Associate unique label and description IDs, use native disabled semantics and expose invalid state.
- Derive disabled, busy and error presentation from props during render. Keep demo state in stories. Avoid effects that mirror props, nested component definitions and speculative memoization. Apply the [React skill](../../../../.agents/skills/vercel-react-best-practices/SKILL.md) to client rendering and bundle boundaries only.

### 3. Typography and review

Use locally packaged fonts with verified redistribution terms and Cyrillic coverage. Use Space Grotesk with Inter fallback for display, Inter Medium 13/20 for labels, IBM Plex Mono Medium 13/20 for input samples and Regular 11/16 for hints. Include system sans-serif and monospace fallbacks. Verify glyphs and metrics in the browser. Remote font services introduce network-dependent rendering.

Use a Vite-based Storybook inside apps/web with root preview and static build scripts. Keep the existing root verify entry point. Use Vitest and Testing Library for semantics and state transitions. Serve the static stories on loopback for Playwright Chromium and axe-core checks, independent of the API. Fail verification for missing stories, broken interactions, unexpected API traffic, layout overflow or accessibility violations in reviewed examples. Test at 360, 768, 1024 and 1440 CSS pixels with normal and blocked fonts. Exercise Chromium on Windows and Linux CI. Broader browser coverage remains a later release decision.

Capture stable 360 and 1440 px reference views in Linux after fonts settle. Compare against source bindings, review keyboard states and Cyrillic visually and present deviations for owner review before accepting initial baselines. Only reviewed references become regression expectations. Never auto-accept changed output. Keep baseline review distinct from proposal approval.

## Risks / Trade-offs

- Pale borders and missing font glyphs can escape automated scans. Pair computed styles and keyboard tests with visual inspection and record any accessibility adjustments.
- Extra preview tooling can affect clean install, builds and bundle size. Check lockfile fixtures, production module output, Turbo inputs and the existing verification runner. Keep preview dependencies development-only.
- Record any source drift before changing approved mappings. Preserve the existing readiness request and avoid adding controls to the live shell solely for demonstration.

## Migration Plan

Introduce preview configuration, shared theme, then controls and regression checks. Verify the existing smoke journey after applying the theme. Rollback restores the prior stylesheet, workspace manifests, lockfile and verification configuration together. No data migration is needed.
