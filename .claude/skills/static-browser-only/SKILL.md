---
name: static-browser-only
description: "Keep everything client-side on a static host: no servers, no API keys, and no uploading of user images. Use when choosing any dependency, API, or design."
---

# static-browser-only

Keep everything client-side on a static host: no servers, no API keys, and no uploading of user images.

## How
- No servers, serverless functions, API keys, accounts, or cloud storage.
- Photos, names, answer keys, and grades never leave the device. No analytics that send any of them.
- Self-host runtime dependencies from the site itself and pin their versions.
- If a requirement seems to need a server, stop and report it to the orchestrator.

## Done when
The built site works from static files, and the Network panel shows no request carrying user data.
