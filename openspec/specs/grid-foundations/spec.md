# grid-foundations Specification

## Purpose

Let contributors review the web client's visual language and exercise accessible controls with realistic Russian text before integrating business workflows.

## Requirements

### Requirement: Independent component catalog
Contributors SHALL be able to review the GRID foundations, primary button and text field in a local catalog without starting the API or database.

#### Scenario: Preview without services
- **WHEN** a contributor starts the documented preview with both services stopped
- **THEN** the foundations and both control examples render with synthetic content and issue no application API requests

#### Scenario: Production isolation
- **WHEN** the production web build is served
- **THEN** it loads no catalog runtime, story modules or sample fixtures

### Requirement: Shared GRID styling
The catalog SHALL expose the approved GRID palette, semantic mappings, spacing, dimensions and type samples and use the same visual definitions as the web client.

#### Scenario: Inspect the theme
- **WHEN** a reviewer opens the foundations example
- **THEN** all 12 primitives, 13 semantic aliases and 18 metrics are identifiable by name and value, including the accent #FF4F24 and zero control radius

#### Scenario: Existing application shell
- **WHEN** a user opens the application root with the shared theme
- **THEN** the Russian heading and status region remain visible, use the catalog's typography and colors and report readiness through the existing same-origin request

### Requirement: Primary button interaction
The medium primary button SHALL expose its visible label as its accessible name, provide distinct default, hover, keyboard focus, disabled and pending states and prevent repeated actions while pending.

#### Scenario: Pointer feedback
- **WHEN** the pointer enters and leaves the enabled button
- **THEN** the background changes from accent to ink and back, with inverse text during hover

#### Scenario: Keyboard activation
- **WHEN** a keyboard user tabs to an enabled button and presses Enter or Space
- **THEN** focus is visible and each individual activation invokes the action exactly once

#### Scenario: Blocked activation
- **WHEN** a user attempts pointer or keyboard activation while the button is disabled or pending
- **THEN** no action fires and the pending example communicates progress through accessible text

### Requirement: Labeled text field
The single-line field SHALL associate its visible label and supporting text with the input and distinguish focus, invalid and disabled states.

#### Scenario: Focus and entry
- **WHEN** a user selects the label or tabs into an enabled field and types Cyrillic text
- **THEN** the input has visible focus, preserves the entered text and exposes its label and hint to assistive technology

#### Scenario: Validation transition
- **WHEN** an error appears and subsequently clears
- **THEN** the field preserves its value, exposes the invalid state and associated visible error while invalid, and restores the hint without a stale error when valid

#### Scenario: Disabled field
- **WHEN** a user navigates past a disabled field and attempts to edit it
- **THEN** it is skipped by sequential keyboard navigation and its value remains unchanged

### Requirement: Readable Russian samples
The catalog SHALL keep Russian headings, control labels, help and error text readable at 360, 768, 1024 and 1440 CSS pixels with both preferred and fallback fonts.

#### Scenario: Long localized copy
- **WHEN** the long-copy examples render at each review width
- **THEN** labels and messages wrap without clipping, overlap or horizontal page scrolling and keyboard focus remains visible

#### Scenario: Font failure
- **WHEN** preferred font requests fail at each review width
- **THEN** fallback fonts display the complete Cyrillic samples including both cases of the letter yo, digits and punctuation without missing glyphs or layout collisions
