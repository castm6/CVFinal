# Good brief and good report (illustrative)

## Brief to indexeddb-expert
- **Goal:** build the scan library module.
- **Read:** docs/03-indexeddb-storage.md and your knowledge folder.
- **Contract:** `saveScan(record) -> Promise<id>`; resolves only after the transaction completes.
- **You may edit:** public/db.js.
- **Done when:** a saved Blob survives reload and an aborted save leaves nothing behind.

## Report back
- **Done:** public/db.js.
- **Checked:** (the exact command) and (its actual output).
- **Not tested:** Safari; quota exhaustion.
- **Needs:** frontend-engineer to call `saveScan` and show its error.

## What the orchestrator does next
Reads the evidence, sends the module to qa-test-engineer, then copies the contract into the frontend-engineer brief.
The two experts never message each other.
