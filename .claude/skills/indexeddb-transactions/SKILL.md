---
name: indexeddb-transactions
description: "Write atomic saves and deletes; handle abort, blocked, versionchange, and VersionError. Use when reading or writing the database."
---

# indexeddb-transactions

Write atomic saves and deletes; handle abort, blocked, versionchange, and VersionError.

## How
- Report a write as saved only on the transaction's `complete` event.
- Handle `abort` and `error`.
- Prepare Blobs before opening the transaction; do not await unrelated work inside it.
- Close the connection on `versionchange`; show a message on `blocked`; handle `VersionError`.

## Done when
Failure paths were tested and leave no half-written records.
