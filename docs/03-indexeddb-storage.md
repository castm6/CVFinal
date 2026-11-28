# 3. IndexedDB storage

## Basics
A transactional, asynchronous, same-origin object store with indexes. It stores anything the structured clone algorithm supports, including Blobs, and works in windows and workers.
Source: [MDN IndexedDB API](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API)

Because it is per origin, localhost, Netlify preview URLs, and the production URL each have a **separate library**.

## Schema [Design]
| Store | Key | Fields |
|---|---|---|
| `answerKeys` | `id` (auto-increment) | `name`, `answers`, `createdAt`, `updatedAt`; index `byName` |
| `results` | `id` (auto-increment) | `keyId`, `keySnapshot`, `studentName`, `createdAt`, `detected`, `corrections`, `darkness`, `threshold`, `score`, `total`, `ms`, `original` (JPEG Blob), `sheet` (flattened PNG Blob); indexes `byCreatedAt`, `byKey` |
| `settings` | `key` | `value` |
| `history` | `id` (auto-increment) | `resultId`, `action`, `at`; index `byAt` |

`keySnapshot` copies the answers used for grading, so editing or deleting a key does not silently change old grades. Store Blobs, not base64 strings. Release preview URLs with `URL.revokeObjectURL`.

**Reset app data:** confirm first and say it is permanent, then clear all four stores in one transaction. **Export:** offer a CSV of scores and a JSON file of keys and results.

## Versions and upgrades
- `onupgradeneeded` fires for a new database or a higher version. Create or change stores and indexes only there.
- Versions are integers.
- Opening with a lower version than the stored one raises `VersionError`.
- Changing a store's `keyPath` means deleting and recreating it, which **loses its data** unless migrated.
- Old open connections block upgrades. Close on `versionchange`; handle `blocked` on the opener.

Sources: [MDN Using IndexedDB](https://developer.mozilla.org/docs/IndexedDB/Using_IndexedDB), [blocked event](https://developer.mozilla.org/en-US/docs/Web/API/IDBOpenDBRequest/onblocked)

```js
// sketch, not run
function openDB(onBlocked) {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('bubble-grader', 1);
    req.onupgradeneeded = (e) => {
      const db = req.result;
      if (e.oldVersion < 1) {
        db.createObjectStore('answerKeys', { keyPath: 'id', autoIncrement: true })
          .createIndex('byName', 'name');
        const results = db.createObjectStore('results', { keyPath: 'id', autoIncrement: true });
        results.createIndex('byCreatedAt', 'createdAt');
        results.createIndex('byKey', 'keyId');
        db.createObjectStore('settings', { keyPath: 'key' });
        db.createObjectStore('history', { keyPath: 'id', autoIncrement: true })
          .createIndex('byAt', 'at');
      }
      // Later versions: add `if (e.oldVersion < 2) { ... }`
    };
    req.onblocked = () => onBlocked(); // "Close other tabs of this app"
    req.onsuccess = () => {
      const db = req.result;
      db.onversionchange = () => { db.close(); alert('App updated. Reload this tab.'); };
      resolve(db);
    };
    req.onerror = () => reject(req.error);
  });
}
```
A `blocked` request is still pending: it can continue once the other connections close.

## Transactions
- Modes: `readonly`, `readwrite`, `versionchange`.
- A transaction becomes inactive if control returns to the event loop with no pending request. Create Blobs and thumbnails **before** opening it; don't await unrelated async work inside it.
- An unhandled request error aborts the whole transaction.
- Don't start important writes in unload handlers.

Source: [MDN Using IndexedDB](https://developer.mozilla.org/docs/IndexedDB/Using_IndexedDB)

```js
function saveResult(db, record) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(['results', 'history'], 'readwrite');
    let id;
    const add = tx.objectStore('results').add(record);
    add.onsuccess = () => {
      id = add.result;
      tx.objectStore('history').add({ resultId: id, action: 'created', at: Date.now() });
    };
    tx.oncomplete = () => resolve(id);          // report "saved" only here
    tx.onabort = () => reject(tx.error);        // includes quota failures
  });
}
```

## Storage limits and eviction
Per MDN (these are limits, not guaranteed free space):

| Browser | Best-effort quota per origin |
|---|---|
| Chrome / Edge | up to 60% of total disk |
| Firefox | smaller of 10% of disk or 10 GiB (shared across a site group) |
| Safari 17+ browser | about 60% of disk |

- Over-quota writes fail with `QuotaExceededError`.
- Data is best-effort by default. Eviction removes **all** of an origin's data.
- `navigator.storage.persist()` requests persistence; it may be refused.
- `navigator.storage.estimate()` gives approximate usage and quota.
- Safari with cross-site tracking prevention can delete script-created data after seven days of browser use without interaction with the site.
- Private browsing data is usually removed when the session ends.

Source: [MDN storage quotas and eviction](https://developer.mozilla.org/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)

[Design] Request persistence after the first save, show usage on the results screen, handle quota errors with a "delete or export results" message, and provide a download/export button. A refresh keeps the data, but IndexedDB is not a permanent backup.
