# GRID integration | Explore

The owner selected [GRID in Figma](https://www.figma.com/design/IDDsJhuvkGe3ysw5n0ESjM/GRID?node-id=0-1) as the visual reference. The file uses the OFF-GRID naming convention. Only the Figma design exists. Keep the original file unchanged unless the owner explicitly requests edits.

## Inventory observed in Figma

Seven sections cover foundations, controls, structure, feedback, navigation, data display and utilities. The file contains 46 component sets and 43 variables across Primitives (12), Semantic (13) and Metrics (18).

- Typography includes Space Grotesk, Inter and IBM Plex Mono. Check Cyrillic coverage and fallback metrics before approving Russian layouts.
- The orange primitive is #FF4F24. Control radius is 0 px. Spacing steps are 0, 2, 4, 8, 12, 16, 24, 32, 48 and 64 px.
- Preserve semantic roles for surfaces, text, lines, accents, disabled states, danger and success. Verify actual variable mappings in Figma before copying values.

## Selected adoption strategy

Keep Storybook and components inside the web application. Map GRID variables and typography to CSS variables and Tailwind CSS. Use shadcn/ui with Base UI primitives where available. Introduce components as approved features require them. No separate published UI package is planned.

| Product surface | Existing design references | Work to evaluate |
|---|---|---|
| Sign-in and booking forms | Input / Field, Select, Form, Textarea, Dialog | Validation, Russian text, mobile layout |
| Search and room list | Checkbox, Card, Badge, Button | Capacity and equipment filters |
| Day schedule | [Calendar](https://www.figma.com/design/IDDsJhuvkGe3ysw5n0ESjM/GRID?node-id=2-1284), Popover | Calendar selects dates or date ranges. Design the room timeline, booking block and time range picker separately. |
| Administration | Table, Pagination, Alert Dialog | Confirmation preview and reason input |
| Notifications and feedback | Alert, Toast, Skeleton, Drawer | Persistent inbox and unread state |

## Review checklist for future changes

1. Inspect relevant Figma variants and token bindings. Record source links in the change design.
2. Compare Storybook stories for default, focus, hover, disabled, loading and error states where applicable. Include long Russian strings and keyboard interactions.
3. Check keyboard navigation, visible focus, contrast, status labels independent of color, empty states and duplicate submission protection.
4. Compare desktop and compact mobile layouts before approving visual regression baselines. Show only authorized booking details in every layout.

Desktop-first responsive web is selected. Proposed checks cover widths of 360–767, 768–1023, 1024–1439 and 1440+ CSS pixels. Consider a compact agenda and full-screen mobile booking form. Confirm the browser matrix and mockup approval process in [open questions](open-questions.md).
