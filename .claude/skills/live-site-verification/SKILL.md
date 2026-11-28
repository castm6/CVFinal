---
name: live-site-verification
description: "Check the deployed URL: headers, worker readiness, webcam over HTTPS, and persistence after refresh. Use when checking a deployed URL."
---

# live-site-verification

Check the deployed URL: headers, worker readiness, webcam over HTTPS, and persistence after refresh.

## How
- Use a fresh browser profile.
- Check status, `Content-Type`, and cache headers for the page, scripts, and any `.wasm`.
- Run: worker ready, create a key, upload, grade, save, refresh, result still present, then reload offline.
- Check webcam over HTTPS on a real device, or report it as not tested.

## Done when
Each check has an observed result from the deployed URL.
