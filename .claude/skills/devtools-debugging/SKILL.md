---
name: devtools-debugging
description: "Use Console, Network, Sources, and Application to diagnose hangs and inspect or reset storage. Use when diagnosing hangs or data problems."
---

# devtools-debugging

Use Console, Network, Sources, and Application to diagnose hangs and inspect or reset storage.

## How
- Check Console, then Network, then Sources (pause and switch between page and worker threads), then Application.
- Application, IndexedDB shows databases and records; refresh because the view is not live.
- Warn before Delete database or Clear site data: saved answer keys and results are lost.
- Follow `docs/05-hangs-and-devtools.md`, least destructive step first.

## Done when
The cause is reproduced and identified, not just cleared away.
