# Web implementation and fallbacks

Source: <https://web.dev/articles/backdrop-filter>
Source: <https://developer.chrome.com/blog/css-prefers-reduced-transparency.md.txt>

Notes are paraphrased from the source (read 2026-11-27 through a tool that returns summaries or extracts). Check exact wording at the link.

## Notes
- `backdrop-filter` needs a partly transparent element and creates a stacking context.
- Guard with `@supports` and provide a fallback.
- It can cost performance; test it.
- `prefers-reduced-transparency` had limited support on the fetched page (Chrome and Edge 118; Firefox behind a flag; not Safari). That may have changed.

## For this project [Design]
- Make the baseline readable without the preference query.
