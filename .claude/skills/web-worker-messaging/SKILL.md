---
name: web-worker-messaging
description: "Use typed messages, transferable buffers, job ids, timeouts, and worker restart. Use when work crosses the page and worker boundary."
---

# web-worker-messaging

Use typed messages, transferable buffers, job ids, timeouts, and worker restart.

## How
- Every request has `type` and a unique `id`; every request gets a `done` or `error` reply.
- Transfer large buffers, and remember the sender loses access, so keep the source image.
- Run one job at a time and ignore stale ids.
- Time out startup and jobs. On timeout or worker error: reject, `terminate()`, create a new worker, wait for ready.

## Done when
A deliberately stuck job recovers and the next job succeeds.
