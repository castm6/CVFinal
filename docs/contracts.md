# Contracts (version 1)

Owner: orchestrator. Agreed before parallel building. Source of truth for scope, layout, and rules: [00-use-case.md](00-use-case.md). If this file disagrees with it, 00 wins and the conflict goes to the orchestrator.

To change a contract, report it to the orchestrator, who updates this file and tells every consumer. Everything here is [Design] unless it is listed under "Measured facts". These interfaces have since been built; see test-report.md for what was checked.

## 0. Measured facts about the pinned build
File: `public/vendor/opencv-4.13.0/opencv.js`, 10,964,323 bytes, SHA-256 `63366510248adf3a7eddf3e793dd825404efb7df3749f4d6f8557c7fa4ca8aa0`. Do not edit it.

Re-run by the orchestrator on 2026-11-28 in headless Chromium 158.0.8127.36, in a classic worker served from localhost:
- `importScripts` loads it. One load probe took 757 ms. No separate `.wasm` request is handled by the probe server; the main session reported seeing none.
- `cv` is an object with a `then` method, not a `Promise`. Use `c.then((m) => { delete m.then; resolve(m); })`. Resolving a promise with `m` while it still has `then` can loop forever. After this, `typeof m.then` is `undefined`.
- All names on the main session's existence list were present.
- These ran **without throwing** on a blank 850 x 1100 image: `matFromImageData`, `cvtColor`, `adaptiveThreshold` (block 101), `findContours`, `matFromArray` with `CV_32FC2`, `getPerspectiveTransform` (identity), `warpPerspective` (output 850 x 1100, `data.length` 3,740,000), `getStructuringElement`, `dilate`, `blur`. Output correctness was **not** checked.
- Not run: `mean` with a mask, `circle`, `roi`, `countNonZero`, `approxPolyDP`, `arcLength`, `contourArea`, `isContourConvex`, `boundingRect`, `resize`.
- `cv.HEAPU8.buffer.byteLength` is readable. It started at 134,217,728 (128 MiB) and stayed there over 40 cleaned-up runs. In a following loop that deliberately skipped deletion, it read 128 MiB at leaking runs 5 and 10 and 256 MiB at runs 15 and 20. **A flat heap size alone does not show that nothing leaks** (see 4.4).

## 1. Files and owners
Paths follow the "You own" line in each agent file. Files marked * are not listed there, so the brief must name them.

| Path | Owner | Check |
|---|---|---|
| `public/vision/layout.js`*, `public/vision/classify.js`, `public/vision/pipeline.js` (the first is inside `public/vision/`) | opencv-js-expert | qa |
| `public/worker.js`, `public/worker-client.js` | webassembly-expert | qa |
| `public/vendor/opencv-4.13.0/NOTICE.md`*, `.../LICENSE`* (new files only) | webassembly-expert | qa |
| `public/db.js` | indexeddb-expert | qa |
| `docs/design/flows.md` | ux-designer-apple-hig | qa |
| `docs/design/visual.md`, `public/styles/` | ui-designer-apple-liquid-glass | ux, then qa screenshots |
| `public/index.html`, `public/app.js`, `public/ui/`, `public/sheet.html`*, `public/how-it-works.html`*, `public/resources.html`*, `public/sw.js`* | frontend-engineer | qa |
| `netlify.toml`, `docs/release.md`, `README.md`* | netlify-deploy-expert | qa |
| `tests/` (except `tests/dev/` and the existing `tests/knowledge/`), `docs/test-report.md` | qa-test-engineer | orchestrator |
| `tests/dev/<agent-name>/`* | that builder, for its own checks | not acceptance evidence by itself |
| `docs/plan.md`, `docs/contracts.md`, `docs/handoff-log.md` | orchestrator | user |

No npm dependencies, CDN scripts, servers, or remote requests from the app. External links on the Resources page are plain links.

## 2. Script types and load order
- `public/vision/layout.js` and `classify.js`: **classic scripts** that set a global and also `module.exports` when `module` exists, so the page, the worker, and Node can all use them.
- `public/vision/pipeline.js`: classic script, loaded by the worker only.
- `public/worker.js`: classic worker. `importScripts('vision/layout.js', 'vision/pipeline.js')`, then `importScripts('vendor/opencv-4.13.0/opencv.js')`.
- `public/app.js`, `public/ui/*.js`, `public/db.js`, `public/worker-client.js`: ES modules.
- `index.html` loads `vision/layout.js` and `vision/classify.js` as classic scripts before `app.js`. `sheet.html` loads `vision/layout.js`.
- **The page never loads `opencv.js`.** It loads once per worker instance. A restarted worker loads it again.
- Use relative URLs.

## 3. Shared layout file: `public/vision/layout.js`
Used by both the printable sheet and the vision code. Units are **sheet units** (850 x 1100, origin top left, x right, y down). No other file may repeat these numbers. QA's independent sample generator is the one deliberate exception (it takes them from 00 so that drift is caught).

```js
(function (root) {
  const markers = [{x:60,y:60},{x:790,y:60},{x:790,y:1040},{x:60,y:1040}]; // centres: TL, TR, BR, BL
  const bubble = (q, c) => ({ x: 260 + 90 * c, y: 180 + 42 * q });          // q 0..19, c 0..3
  const SheetLayout = {
    width: 850, height: 1100,
    markerSize: 40, markers,
    orientationBar: { x: 110, y: 45, width: 120, height: 30 },
    questions: 20, choices: ['A','B','C','D'],
    bubbleRadius: 14, sampleRadius: 9,
    bubble,
    // Printed text only; kept outside every sampled circle
    questionLabel: (q) => ({ x: 225, y: 180 + 42 * q }),  // right-aligned, vertically centred
    choiceLabel: (c) => ({ x: 260 + 90 * c, y: 148 }),    // centred
    labelFontSize: 18,
  };
  for (const m of markers) Object.freeze(m);
  Object.freeze(markers);
  root.SheetLayout = Object.freeze(SheetLayout);
  if (typeof module !== 'undefined') module.exports = SheetLayout;
})(typeof self !== 'undefined' ? self : globalThis);
```

`sheet.html` draws the sheet from `SheetLayout` (SVG with `viewBox="0 0 850 1100"`), prints at 8.5 x 11 in with `@page { size: letter; margin: 0 }`, tells the user to print at 100% with all four markers visible, and hides on-screen controls when printing. Any extra printed text (title, name line) must stay clear of the markers, the bar and its mirror positions beside the other markers, and the bubbles. It must not form a solid square.

## 4. Vision (owner: opencv-js-expert)

### 4.1 Coordinate spaces
| Space | Meaning |
|---|---|
| Working image pixels | The decoded photo after EXIF orientation, long side at most 2500 px. Sent to the worker. All `corners` and `found` points use it. |
| Display CSS pixels | The on-screen preview. Frontend only; converted to working pixels before sending. |
| Sheet units | 850 x 1100. The flattened sheet is exactly 850 x 1100 pixels, so 1 px = 1 unit. |

`corners` are four **marker centres**, in clockwise order as seen in the image, starting with the one nearest the image's top left. That one need not be the sheet's TL; the pipeline resolves rotation.

### 4.2 `self.BubblePipeline.analyze(cv, imageData, options) -> result`
Synchronous. `imageData` is `{width, height, data: Uint8ClampedArray}` (RGBA). `options` is `{corners: null | [{x,y} x4]}`. It reads `self.SheetLayout`. It returns plain data only (no Mats, no views into the Wasm heap).

Success:
```js
{ ok: true,
  darkness: number[20][4],        // 0 white .. 1 black, relative to nearby paper
  sheet: { width: 850, height: 1100, buffer: ArrayBuffer },  // RGBA, upright
  corners: [{x,y} x4],            // sheet order TL,TR,BR,BL, in working image pixels
  cornersSource: 'auto' | 'manual',
  rotation: 0 | 90 | 180 | 270,   // clockwise rotation of the sheet as it appears in the photo
  mem: { liveHandles: 0, heapBytes: number } }
```
Expected rejection (a result, **not** a thrown error, and it carries no darkness and no grade):
```js
{ ok: false,
  reason: 'markers_not_found' | 'markers_mismatch' | 'orientation_failed',
  found: [{x,y}],                 // candidate centres, may be empty
  mem: { liveHandles: 0, heapBytes: number } }
```
- `markers_not_found`: automatic detection could not pick exactly one consistent set of four. If in doubt, return this.
- `markers_mismatch`: supplied corners are degenerate or self-crossing, or after flattening a marker position is not a solid dark square. A hidden marker cannot be placed by guesswork. [Verify] Tune the tolerance so faint but real markers pass.
- `orientation_failed`: not exactly one of the four rotations has the bar in place. Mirrored images fail here.
- Unexpected failures throw. Every Mat and MatVector, including each `contours.get(i)` and `roi`, is deleted on **every** path, including throws.
- The pipeline never classifies or scores.

### 4.3 `ClassifyRules` (`public/vision/classify.js`)
Pure JavaScript, global `ClassifyRules`.
```js
ClassifyRules.DEFAULT_FILL = 0.40; ClassifyRules.UNCLEAR_MIN = 0.15;   // unclear limit is fixed
ClassifyRules.FILL_MIN = 0.25; ClassifyRules.FILL_MAX = 0.70; ClassifyRules.FILL_STEP = 0.01;

classifyRow(row, fill) -> { status: 'answered'|'blank'|'double'|'unclear', choice: 'A'|'B'|'C'|'D'|null }
classifySheet(darkness, fill) -> detected[20]
finalAnswers(detected, corrections) -> ('A'|'B'|'C'|'D'|null)[20]
needsReview(detected, corrections) -> number[]          // 0-based indexes
scoreSheet(finals, keyAnswers) -> { score, total: 20 }
```
Rules, in order: any value `v` with `UNCLEAR_MIN <= v < fill` gives `unclear`; otherwise count `v >= fill`: 0 is `blank`, 1 is `answered`, 2 or more is `double`. `choice` is non-null only for `answered`.

`corrections` is `{ [questionIndex]: 'A'|'B'|'C'|'D'|null }`. A present entry overrides detection; `null` means "no valid answer" and scores zero. A question needs review when its detected status is `unclear` and it has no entry (test with own-property, not truthiness). Confirming an unclear answer also writes an entry.

The slider calls `classifySheet` again on stored darkness; it does not call the worker. Corrections persist across slider changes and reset for a new photo.

### 4.4 Leak evidence
`mem.liveHandles` is tracked creations minus deletions at the end of the call and must be 0. Create every OpenCV object through the tracker. Because a self-report misses untracked objects, QA also needs both:
1. Enough repeated full-size jobs in one worker instance that a plausible one-Mat leak (an 850 x 1100 single-channel Mat is about 0.9 MB) would exceed the initial heap slack: at least 200 successful runs plus rejection runs. Report `heapBytes` at start, middle, and end, and confirm the worker did not restart.
2. A code review of every OpenCV allocation, including temporaries returned by calls.

## 5. Worker (owner: webassembly-expert)

### 5.1 Messages (every message has `type` and `id`; startup messages use `id: 0`)
| Direction | Message |
|---|---|
| worker to page | `{type:'ready', id:0, loadMs}` |
| worker to page | `{type:'init_error', id:0, message}` |
| page to worker | `{type:'grade', id, width, height, buffer, corners}` (`buffer` transferred) |
| worker to page | `{type:'done', id, result, processMs}` (`result` as in 4.2; `result.sheet.buffer` transferred) |
| worker to page | `{type:'error', id, code:'pipeline_error'\|'bad_request'\|'not_ready', message}` |
| page to worker | `{type:'debug_hang', id}` (busy loop, for the recovery test) |

The worker replies to every `grade` message unless it is terminated or crashes. `processMs` is measured in the worker around `analyze` and is the **processing time shown to the user** (it excludes load and decode).

### 5.2 `createGradeClient(options)` (`public/worker-client.js`, ES module)
```js
const client = createGradeClient({ workerUrl: 'worker.js', startupTimeoutMs: 60000,
                                   jobTimeoutMs: 20000, onState: ({state, error}) => {} });
client.state                    // 'loading' | 'ready' | 'busy' | 'failed'
client.whenReady()              // Promise<{loadMs}>
client.grade(imageData, {corners = null} = {})  // Promise<{...result, processMs}>
client.retry()                  // new worker after 'failed'
client.debugHang()              // Promise that rejects with job_timeout
client.dispose()
```
- Rejections are `Error` with `.code`: `load_failed`, `load_timeout`, `not_ready`, `busy`, `job_timeout`, `worker_crashed`, `pipeline_error`, `bad_request`, `disposed`.
- `ok:false` results **resolve**.
- `grade` copies pixels before transfer, so the caller's `imageData` stays usable.
- One job at a time. Stale ids and messages from a terminated worker are ignored.
- On job timeout or crash: reject the job, terminate, start a new worker, report `loading` then `ready`. Never retry the job automatically.
- On startup failure or timeout: terminate, report `failed` with the error. `retry()` starts again. A restart that fails also ends in `failed`.
- Timeout values are starting values; tune them on a slow device.
- `app.js` assigns `window.__test = { client }` **only** when the URL has `?test=1`.

## 6. Database (owner: indexeddb-expert), `public/db.js`
Database `bubble-grader`, version **1**. Stores and indexes as in [03-indexeddb-storage.md](03-indexeddb-storage.md).

```js
openDatabase({ name = 'bubble-grader', onBlocked, onVersionChange } = {}) -> Promise<db>
db.listKeys()                  // sorted by name
db.getKey(id)                  // record or null
db.saveKey({id?, name, answers}) -> id   // sets createdAt/updatedAt
db.deleteKey(id)               // saved results are kept (they hold keySnapshot)
db.saveResult(record) -> id
db.listResults()               // newest first
db.getResult(id)               // record or null
db.deleteResult(id)
db.getSetting(key, fallback)   db.setSetting(key, value)   // threshold key: 'fillThreshold'
db.exportData() -> { json: string, csv: string }
db.resetAll()                  // clears all four stores in ONE transaction
db.estimate() -> {usage, quota} | null
db.requestPersistence() -> boolean       // frontend calls it after the first save
db.close()
```
- Write promises resolve only on `transaction.oncomplete`. Result saves and deletes write their `history` row (`'created'`, `'deleted'`) in the same transaction.
- Errors are `DbError` (exported) with `.code`: `unavailable`, `version`, `quota`, `aborted`, `invalid`, `not_found`, `closed`.
- Blocked: call `onBlocked()`; the open stays **pending** and resolves once other tabs close.
- `versionchange`: close the connection, call `onVersionChange()`; later calls reject `closed`.
- Key validation: trimmed non-empty name (at most 80 characters) and exactly 20 answers, each `A` to `D`.

Result record:
```js
{ id, keyId, keySnapshot: {name, answers: string[20]}, studentName,   // student or sheet name, required, at most 80 chars
  createdAt,                       // ms since epoch
  detected: [{status, choice}] /*20*/, corrections: {}, darkness: number[20][4],
  threshold, score, total: 20, ms, // ms = processMs
  cornersSource: 'auto'|'manual', original: Blob /* image/jpeg working image */, sheet: Blob /* image/png */ }
```
`saveResult` rejects `invalid` if any `unclear` entry in `detected` has no correction. There are no drafts. `detected` is never overwritten by corrections. Blobs are made before the transaction opens.

Export (images are **not** included; the interface must say so):
- JSON: `{app:'bubble-sheet-grader', formatVersion:1, exportedAt, answerKeys:[...], results:[records without original and sheet], history:[...]}`.
- CSV: `id,date,name,answer_key,score,total,threshold,changed_questions,q1..q20,detected1..detected20`. `date` is ISO 8601. `q*` are final answers (empty for none). `detected*` is a letter or `blank`, `double`, `unclear`. `changed_questions` lists 1-based numbers joined with `;` where an entry in `corrections` exists. Quote per RFC 4180 and prefix `'` to any cell starting with `=`, `+`, `-`, `@`, tab, or CR (spreadsheet formula injection).

## 7. Interface behavior every builder needs
Wording, layout of flows, and states belong to ux; appearance to ui. These are fixed:
- Grade is disabled until the worker is `ready` and an answer key is chosen. Loading, failed (with Retry), and restarting states are visible.
- Input: `createImageBitmap(file, {imageOrientation:'from-image'})` [Verify], scale to a long side of at most 2500 px. Unsupported or corrupt files get a clear message. The webcam capture is never mirrored. Stop all camera tracks on capture, cancel, leaving the view, and page hide; a pending permission prompt can be cancelled; upload always remains available.
- Manual markers: four handles on the photo, movable by pointer drag and by keyboard (focusable; arrows move 1 working px, Shift+arrows 10; each has an accessible name). A non-drag pointer method is also expected (select a handle, then click the photo). Then call `grade` with `corners`.
- No grade is shown or saved for an `ok:false` result. `orientation_failed` asks for a new photo, per 00.
- Review: flattened sheet with every answer marked, not by color alone, plus an equivalent text list. Blank, double, and unclear are flagged and can be corrected. Save is disabled while `needsReview` is not empty. Corrections are visibly distinct from detections, also in saved results.
- Delete key, delete result, and Reset app data each need a confirmation. Reset says it permanently erases keys, results, and settings, and offers export first. It does not need to remove the offline app cache.
- `onBlocked`: "close other tabs". `onVersionChange`: ask to reload. `quota`: suggest exporting then deleting results, and keep the unsaved review on screen.
- Render user text with `textContent`, never as HTML.
- Release object URLs.
- Pages: How it works (shows the OpenCV.js steps) and Resources, both linked from the app. Resources links every source: the official docs cited in `docs/`, https://github.com/castm6/CVFinal, https://cvfinal-doc-scanner.netlify.app/guide/, and the OpenCV license and source.

## 8. Offline and deploy
- `sw.js` precaches every file the app needs from `public/`, including all pages, styles, scripts, the worker, vision files, `opencv.js`, and its notices. Cache name `bubble-grader-v<N>`; bump N on every release. `activate` deletes old `bubble-grader-*` caches only. It never touches IndexedDB. Cache-first for precached files; match navigations with the query string ignored. A new worker waits for old tabs to close.
- A QA test compares the precache list with the files in `public/`.
- `netlify.toml`: `publish = "public"`, no build command. `/vendor/opencv-4.13.0/*` gets `public, max-age=31536000, immutable` (add notices before the first release; a later change to any file there needs a new folder name if browsers must see it). Everything else, including `sw.js`, revalidates. No catch-all redirect: a missing file returns 404.
- Do not add a Content-Security-Policy unless the real worker has been tested under that exact policy. [Verify] The build may need `wasm-unsafe-eval` or `unsafe-eval`.
- The OpenCV license text and version-tagged source link come from the official repository (https://github.com/opencv/opencv, tag 4.13.0). [Verify] Confirm the license from that tag; do not write it from memory. If it cannot be fetched, report that.
