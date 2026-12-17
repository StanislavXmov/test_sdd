# Tasks

## 1. Independent preview

- [x] 1.1 Configure Storybook with Vite inside apps/web and root preview and static build commands. Pin compatible dependencies and verify frozen install and both commands with the API and database stopped. Document prerequisites in README.
- [x] 1.2 Add an isolated foundations story and test that it renders without API requests. Verify production module output excludes stories, sample fixtures and Storybook runtime.

## 2. Theme and typography

- [x] 2.1 Map the 43 GRID variables to shared CSS and Tailwind, document source bindings in the catalog and assert the names, resolved values and aliases against the design table.
- [x] 2.2 Package fonts and record their licenses. Add display, label, input and hint samples with long Russian strings, digits, punctuation and both cases of U+0401. Check rendering with preferred and blocked font resources at all four widths.
- [x] 2.3 Apply the theme to the existing shell. Compare computed colors and type with the catalog and rerun the same-origin readiness smoke test including accessible status text.

## 3. Core controls

- [x] 3.1 Add the primary MD button and stories for default, hover, focus, disabled and pending. Test accessible name, pointer feedback, visible keyboard focus, Enter and Space, and suppression of repeated activation.
- [x] 3.2 Add the labeled field and default, focused, error and disabled stories. Test label association with multiple fields, Cyrillic entry, value retention, hint recovery, disabled tab order and blocked edits.
- [x] 3.3 Extend isolated preview checks to every example. Run Chromium and axe-core at the review widths, verify text layout and focus with font fallback, and check that all controls render without backend traffic.

## 4. Integration and evidence

- [x] 4.1 Include static preview and browser checks in root verification and CI. Prove an intentionally broken fixture fails verification, then rerun clean checks and confirm production isolation and frozen install.
- [x] 4.2 Capture Linux reference views at 360 and 1440 px, compare with the linked GRID variants and document deviations. Present the reference set for owner review and enable visual comparisons only against accepted baselines.
- [x] 4.3 Run uncached verification and strict OpenSpec validation. Map every new scenario and affected Change 01 regressions to evidence in the verification report, distinguishing local, hosted and manual results.
