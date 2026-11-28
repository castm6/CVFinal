# open(), versions, and onupgradeneeded

Source: <https://developer.mozilla.org/docs/Web/API/IDBFactory/open>
Source: <https://developer.mozilla.org/docs/IndexedDB/Using_IndexedDB>

Notes are paraphrased from the source (read 2026-11-27 through a tool that returns summaries or extracts). Check exact wording at the link.

## Notes
- `indexedDB.open(name, version)` returns a request; results arrive as events.
- A version that is not greater than zero throws `TypeError`. Opening below the stored version fails with `VersionError`.
- `upgradeneeded` fires for a new database or a higher version.
- Versions are integers.
