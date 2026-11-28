# onblocked and versionchange

Source: <https://developer.mozilla.org/en-US/docs/Web/API/IDBOpenDBRequest/onblocked>
Source: <https://developer.mozilla.org/docs/IndexedDB/Using_IndexedDB>

Notes are paraphrased from the source (read 2026-11-27 through a tool that returns summaries or extracts). Check exact wording at the link.

## Notes
- `blocked` fires on the open request when another open connection prevents an upgrade.
- Existing connections should call `db.close()` in `onversionchange`.
- The upgrade can continue after the other connections close.
