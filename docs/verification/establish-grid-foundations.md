# Change 02 verification | 2026-12-17

Local working tree on `change/establish-grid-foundations` based on `1c2b546`. Identify the implementation commit with `git log -1 --diff-filter=A -- apps/web/catalog.mjs`. [Hosted verification](https://github.com/StanislavXmov/test_sdd/actions/runs/50124858836/job/154556381342) passed for implementation commit `3aa8de1`. [Approved design](../../openspec/changes/archive/2026-12-17-establish-grid-foundations/design.md) and [ADR 0003](../decisions/0003-browser.md) govern the comparison.

## Reproduction

Use the [README](../../README.md) commands. Windows x64, Node 22.24.0, pnpm 11.1.1. Frozen install, Storybook dev smoke and static build passed without project services. An unrelated PostgreSQL container remained running. The isolated test stack starts during Vitest.

`pnpm verify` passed lint, type checking (0/4 cached), build (0/3 cached), static Storybook, browser checks and 11 Vitest tests in five files (Vitest start 20:42:21 MSK, 13.76 s). Changing the foundations attribute to data-broken temporarily made the [runner](../../scripts/verify.mjs) exit 1 at storybook:test. Restoring it restored the passing gate. The existing [CI workflow](../../.github/workflows/verify.yml) runs the same command. The PR run passed Gitleaks, the high-severity audit gate and Linux verification in the same workflow. Storybook warns about large preview chunks and ignored module directives.

## Local scenario evidence

Every row uses `pnpm verify` on the revision above. [Catalog checks](../../apps/web/catalog.mjs) run against built stories. Chromium and axe-core passed ten stories at 360, 768, 1024 and 1440 CSS pixels with normal and blocked fonts on Windows and in Linux Playwright 1.66.0 Noble. Linux consumed the Windows static build. This covers browser behavior only on Linux.

| Requirement | Scenario | Test and result |
|---|---|---|
| Independent component catalog | Preview without services | review and index comparison passed for all ten stories without API traffic |
| Independent component catalog | Production isolation | [production-isolation](../../apps/web/vite.config.ts) inspected emitted chunk modules and passed |
| Shared GRID styling | Inspect the theme | foundations matched all 43 names, bindings and resolved values |
| Shared GRID styling | Existing application shell | [smoke and checkTypography](../../apps/web/smoke.mjs) passed same-origin HTTP 200, heading, status and shared styles |
| Primary button interaction | Pointer feedback | interact passed accent to ink/inverse and back |
| Primary button interaction | Keyboard activation | interact passed visible Tab focus and counts 1 and 2 after Enter and Space |
| Primary button interaction | Blocked activation | interact passed disabled and busy pointer and keyboard attempts, zero calls and status text |
| Labeled text field | Focus and entry | interact passed Tab, label click, focus and Cyrillic entry |
| Labeled text field | Validation transition | [validation transition preserves input and restores only its own hint](../../apps/web/src/components/ui/controls.test.tsx) passed with two fields |
| Labeled text field | Disabled field | interact passed focus exclusion and unchanged value |
| Readable Russian samples | Long localized copy | review passed bounds, overlap and focus checks after increasing display line height to 1.3 |
| Readable Russian samples | Font failure | foundations passed font loading and missing glyph comparisons, review passed layout checks |

All thirteen [Change 01 scenarios](initialize-application-workspace.md#scenario-mapping) retain their W, D, H and C test mapping. W passed frozen install and drift in a fresh manifest fixture. D passed the themed readiness journey, migrations, outage and recovery. H passed configuration, deadline, migration failure and API contract checks. C passed local workflow inspection and the hosted PR run passed. The runner also passed the server marker check. Strict OpenSpec validation passed for both durable specs and this change.

## Visual review approved on 2026-12-17

Local adaptations of shadcn/ui base-nova button and input use Base UI with Tailwind. [Font licenses](../../apps/web/public/licenses) ship with both builds under SIL OFL 1.1. Inter supplies Cyrillic for Space Grotesk display text. IBM Plex Mono supplies field values and help text.

Compared the [button set](https://www.figma.com/design/IDDsJhuvkGe3ysw5n0ESjM/GRID?node-id=2-222), [hover](https://www.figma.com/design/IDDsJhuvkGe3ysw5n0ESjM/GRID?node-id=2-201) and [field set](https://www.figma.com/design/IDDsJhuvkGe3ysw5n0ESjM/GRID?node-id=2-282) read-only. The 292 × 40 action sits in a 300 × 48 frame. Hover uses ink. Focus uses an offset 2 px ink outline in place of the orange example. Pending retains the label and adds a status. The first focus capture exposed a selector targeting another button. Scoped story focus and a pre-capture focus assertion fixed it.

The field keeps a 40 px surface and responsive width. Default boundary uses gray-500 (#72726F, about 4.8:1 against white) because line (#C6C6C2, about 1.7:1) is too faint. Accent and danger use inset reinforcement, with an additional outer ink outline on focus. Examples use synthetic Russian copy and a visible click counter.

The owner accepted the [20 Linux references](../../apps/web/baselines) at 360 and 1440 px. The catalog checks exact PNG bytes after fonts settle, before interactions, with animations disabled. The reference environment is Playwright 1.66.0 Noble with a 900 px viewport height and full-page capture. Browser or platform changes may affect rasterization. Investigate differences before requesting new approval.

The negative test substituted a button image for the 360 px foundations reference inside a temporary container copy. The comparison exited nonzero with the expected filename. Restoring the approved image yielded 20 exact matches across the passing 80-case Linux run. The reference directory was mounted read-only.

After approval the Windows frozen install and uncached verification passed again, including all 80 catalog cases and 11 Vitest tests (21:15:44 MSK, 20.92 s).
