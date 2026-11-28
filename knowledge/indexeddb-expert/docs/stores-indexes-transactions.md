# Object stores, indexes, and transactions

Source: <https://developer.mozilla.org/docs/Web/API/IDBObjectStore/createIndex>
Source: <https://developer.mozilla.org/docs/IndexedDB/Using_IndexedDB>

Notes are paraphrased from the source (read 2026-11-27 through a tool that returns summaries or extracts). Check exact wording at the link.

## Notes
- Create stores and indexes only in the upgrade (`versionchange`) transaction.
- `createIndex(name, keyPath, { unique, multiEntry })`; a duplicate index name raises `ConstraintError`.
- A transaction goes inactive once control returns to the event loop with no pending request.
- An unhandled request error aborts the transaction.
