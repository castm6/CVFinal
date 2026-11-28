# Accessibility testing

Source: <https://playwright.dev/docs/accessibility-testing>
Source: <https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements>

Notes are paraphrased from the source (read 2026-11-27 through a tool that returns summaries or extracts). Check exact wording at the link.

## Notes
- `@axe-core/playwright` can find problems such as low contrast, missing labels, and duplicate IDs.
- Automated checks miss many problems; manual testing is still needed.
- WCAG 2.5.7 needs a non-drag pointer path; a keyboard test alone does not cover it.

## For this project [Design]
- axe is not bundled in this repo. Say so if a scan was not run.
