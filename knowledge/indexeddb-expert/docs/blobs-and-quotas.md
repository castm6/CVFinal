# Blobs and storage quotas

Source: <https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API>
Source: <https://developer.mozilla.org/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria>

Notes are paraphrased from the source (read 2026-11-27 through a tool that returns summaries or extracts). Check exact wording at the link.

## Notes
- Anything structured-cloneable can be stored, including files and Blobs.
- Chromium allows an origin up to 60% of total disk; this is not guaranteed free space. Other browsers differ.
- Over-quota writes fail with `QuotaExceededError`.
- Best-effort data can be evicted, all of an origin's data at once. `navigator.storage.persist()` requests persistence; `estimate()` is approximate.
