# Proposal

## Why

The current web shell uses one-off styles and has no isolated component preview. Step 02 gives contributors and the Product Owner a way to review GRID typography, Russian copy and keyboard behavior before account forms arrive in step 04.

## What Changes

- Expose GRID primitives, semantic roles, metrics and typography in a local Storybook catalog using the same theme as the web shell.
- Introduce one medium primary button and one labeled single-line text field, including their interaction and failure states.
- Exercise narrow and desktop layouts, font fallback, keyboard use and accessible feedback with synthetic examples.
- Add repeatable component checks to the existing verification path and document visual review.

## Capabilities

### New Capabilities

- `grid-foundations` — shared visual foundations, control behavior and reviewable examples for the web client.

### Modified Capabilities

## Impact

Changes will affect apps/web, workspace dependencies, verification scripts and CI. Preserve the existing Russian status page, readiness request and API contracts. No changes to Figma, backend, database, authentication, booking screens or distribution as a separate UI library. Other GRID controls follow their first approved use case.
