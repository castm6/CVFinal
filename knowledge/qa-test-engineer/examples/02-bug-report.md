# Bug report format (illustrative; this bug was not observed)
- **Title:** Library stays on "Loading" when an older tab is open
- **Where:** (URL, commit, browser and version, device)
- **Steps:** 1. Open version 1 in tab A. 2. Deploy version 2. 3. Open it in tab B.
- **Expected:** Tab B says to close other tabs.
- **Actual:** Tab B shows "Loading" with no message.
- **Evidence:** console output, screenshot, IndexedDB version from the Application panel
- **Owner:** indexeddb-expert (reported through the orchestrator)
- **Not checked:** Safari, Firefox
