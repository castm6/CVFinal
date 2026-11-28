# Blocking requests in Playwright

Source: <https://playwright.dev/docs/network>

Notes are paraphrased from the source (read 2026-11-27 through a tool that returns summaries or extracts). Check exact wording at the link.

## Notes
- `page.route(pattern, route => route.abort())` blocks matching requests.
- Call `route.continue()` for the rest.
- If a service worker hides requests, set `serviceWorkers: 'block'`.
