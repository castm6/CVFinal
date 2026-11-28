---
name: web-frontend
description: "Build with HTML, CSS, and JavaScript modules, with a responsive layout. Use when writing app markup, styles, or scripts."
---

# web-frontend

Build with HTML, CSS, and JavaScript modules, with a responsive layout.

## How
- Use plain HTML, CSS, and JavaScript modules in `public/`. Add a build step only if the orchestrator approves it.
- Keep modules small: UI, worker client, database.
- Lay out for a phone first, then wider screens.
- Insert user-provided text with `textContent`, never `innerHTML`.

## Done when
The page loads with no console errors at phone and desktop widths.
