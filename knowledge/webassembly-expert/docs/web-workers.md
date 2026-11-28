# Web Workers

Source: <https://developer.mozilla.org/en-US/Web/API/Web_Workers_API/Using_web_workers>

Notes are paraphrased from the source (read 2026-11-27 through a tool that returns summaries or extracts). Check exact wording at the link.

## Notes
- Classic workers load scripts synchronously with `importScripts()`.
- Transferring an `ArrayBuffer` is zero-copy and leaves the sender's buffer unusable.
- `worker.terminate()` stops the worker immediately.
- Worker runtime errors reach `worker.onerror`.

## For this project [Design]
- A synchronous loop cannot read a cancel message; use a timeout and `terminate()`.
