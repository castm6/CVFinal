---
name: netlify-static-deploy
description: "Configure netlify.toml, check file sizes, set MIME and cache headers, use versioned paths, verify, and roll back. Use when configuring or releasing the site."
---

# netlify-static-deploy

Configure netlify.toml, check file sizes, set MIME and cache headers, use versioned paths, verify, and roll back.

## How
- Publish `public/` as a static site with no functions.
- Check the size of every deployed file and test deploy `opencv.js` early.
- Cache long and `immutable` only for versioned paths; a changed file gets a new path.
- Verify response headers after deploy and note how to roll back to the previous deploy.
- Do not publish to production unless the user asked for it.

## Done when
The deploy URL, header check results, and rollback step are recorded.
