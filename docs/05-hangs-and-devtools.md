# 5. Why the app can hang, and how to fix it

## Causes and fixes in code [Design]
| Symptom | Likely cause | Code defense |
|---|---|---|
| "Loading OpenCV" forever | Wrong path, download failure, bad MIME type, readiness callback set too late or missed | startup timeout, `onerror`, Retry |
| Spinner forever, page responds | Worker threw without replying, is stuck, or is processing a huge image | reply on every path, job timeout, `terminate()` and restart, downscale |
| Whole page frozen | Heavy OpenCV or pixel work on the main thread | move it to the worker |
| Slower over time, then errors or tab crash | Undeleted Mats, large images, unreleased object URLs, camera left running | `finally` cleanup, size cap, revoke URLs, stop tracks |
| Saved results never load | Old tab blocks a database upgrade | `onversionchange` closes; `onblocked` tells the user |
| Open fails after rollback | Stored database version is newer than the code (`VersionError`) | never lower the version; show a message |
| Save fails | `QuotaExceededError`, inactive or aborted transaction | handle `onabort`; prepare data first |
| Camera never starts | Prompt ignored, denied, or device unavailable | cancel button and upload fallback |

Background: [file 02](02-wasm-memory-workers.md), [file 03](03-indexeddb-storage.md).

## Fixing it as a user
Try these in order. **The later steps permanently delete saved answer keys and results.** The app's Reset app data button also erases them. Export first if possible.

1. Close every other tab of the app, then reload. This releases old database connections.
2. Open DevTools (F12) and check the **Console** for errors. In **Network**, reload and check that `opencv.js` (and any `.wasm`) loaded.
3. **Inspect data:** Application tab, expand IndexedDB, pick the database to see its origin and version, then pick a store. Data doesn't update live, so click refresh.
4. **Delete one bad record:** select it, then press Delete or click **Delete Selected**.
5. **Clear one store:** open it and click **Clear object store** (clearing `results` removes every saved grade).
6. **Delete the database:** open it and click **Delete database**. Close other tabs first, then reload.
7. **Last resort:** Application tab, open the **Clear storage** pane, leave **IndexedDB** checked, and click **Clear site data**. This clears the selected data types for this site.

Sources: [view and delete IndexedDB data](https://developer.chrome.com/docs/devtools/storage/indexeddb), [Application panel](https://developer.chrome.com/docs/devtools/application) (also shows storage usage and can simulate a custom quota)

## Debugging as a developer
- In **Sources**, pause or set a breakpoint. When paused, use the **Threads** pane to switch between the page and the worker, then read the Call Stack and Scope. Source: [debugging reference](https://developer.chrome.com/docs/devtools/javascript/reference)
- [Verify] Chrome's Task Manager (Shift+Esc) can show whether memory keeps rising. A JavaScript heap snapshot alone may not reveal leaked Mats inside Wasm memory.

## Tests to run [Design]
- Grade 50 times in a row; memory should level off.
- Force a worker loop; the timeout should recover it.
- Keep a v1 tab open and load v2; the user should see what to do.
- Simulate a tiny storage quota; saving should show a clear error.
- Block the `opencv.js` request; Retry should appear.
- Use a blank image or a photo with a hidden marker; the app should offer a retake or manual markers and show no grade.
