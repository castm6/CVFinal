# Caching and file size

Source: <https://docs.netlify.com/build/caching/caching-overview>
Source: <https://answers.netlify.com/t/what-is-the-maximum-allowed-object-size/145182>

Notes are paraphrased from the source (read 2026-11-27 through a tool that returns summaries or extracts). Check exact wording at the link.

## Notes
- Default static response: browser `Cache-Control: public, max-age=0, must-revalidate`; Netlify's CDN caches longer.
- New deploys invalidate the CDN cache, not copies already cached by browsers under a long `max-age`.
- A May 2025 forum reply recommends files of 10 MB or less. It is a recommendation, not a documented hard limit.

## For this project [Design]
- Cache `immutable` only under versioned paths.
