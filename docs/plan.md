# Plan and task board

Owner: orchestrator. Scope: [00-use-case.md](00-use-case.md). Interfaces: [contracts.md](contracts.md). Handoffs: [handoff-log.md](handoff-log.md).

**State on 2026-11-28 (evening):** the app is built in a single-session fallback, so the task table below was not run as written. See [handoff-log.md](handoff-log.md) and [test-report.md](test-report.md). Netlify is not deployed.

## Tasks
| ID | Owner | Deliverable | Needs | Status |
|---|---|---|---|---|
| T0 | orchestrator | `contracts.md`, this plan | none | written, not independently reviewed |
| T1 | opencv-js-expert | `public/vision/` | T0 | not started |
| T2 | webassembly-expert | worker, client, vendor notices | T0 | not started |
| T3 | indexeddb-expert | `public/db.js` | T0 | not started |
| T4 | ux-designer-apple-hig | `docs/design/flows.md` | T0 | not started |
| T5 | netlify-deploy-expert | `netlify.toml`, draft `docs/release.md` | T0 | not started |
| T6 | qa-test-engineer | test plan, independent samples | T0 | not started |
| T7 | ui-designer-apple-liquid-glass | visual spec, `public/styles/` | T4 | not started |
| T7R | ux-designer-apple-hig | review of T7 against T4 | T7 | not started |
| T8 | qa-test-engineer | independent checks of T1 to T5 | T1 to T6 | not started |
| T9 | frontend-engineer | app, sheet, pages, `sw.js` | T1 to T4, T7 accepted (T1 to T3 through T8; T7 through T7R) | not started |
| T10 | qa-test-engineer | full tests of the real app, `docs/test-report.md` | T9 | not started |
| T11 | netlify-deploy-expert | final config, `docs/release.md`, `README.md` | T10 passed | not started |
| T12 | qa-test-engineer | check of T11, and rerun anything changed since T10 | T11 | not started |
| T13 | orchestrator | acceptance, handoff log | T12 | not started |

## Order
| Wave | Run together | Why it is safe |
|---|---|---|
| 1 | T1, T2, T3, T4, T5, T6 | Inputs are ready and no two edit the same file. T2 tests against a stub pipeline kept in `tests/dev/webassembly-expert/` until T1 lands. |
| 2 | T7, then T7R; T8 once T1 to T6 report | T7 needs flows. T8 reads what wave 1 produced. T7 may run beside T8. QA may also check each piece as it arrives. |
| 3 | T9 | Integrates everything. |
| 4 | T10, defect fixes, retest | Owners fix their own files. Fixes to separate files may run in parallel; QA retests after they land. |
| 5 | T11, then T12, then T13 | README needs real test results. |

A task is done only when its evidence has been read **and** its check in the contracts file table has passed. Defects go back to the owner through the orchestrator. If a fix changes any precached file after T11, bump the cache name and rerun the offline test.

## Common brief (put this in front of every task brief)
> You are working on `/home/claude/cvfinal`, a Bubble Sheet Grader that is a static, browser-only site for Netlify. You have none of the earlier conversation. Read `CLAUDE.md`, `docs/00-use-case.md` (source of truth), `docs/contracts.md` (build exactly to it; report problems, do not change it), `docs/plan.md`, the research files in `docs/` that cover your task, and your `knowledge/<your-name>/` folder.
> The official opencv.js 4.13.0 is at `public/vendor/opencv-4.13.0/opencv.js`; do not edit it. Read section 0 of the contracts before loading it. Python cv2, Node, and Playwright with Chromium are installed. No package installs, no npm dependencies, no CDN scripts. Put temporary files in a scratch directory, not the project.
> Edit only the files named in your brief. Other experts may be working at the same time. Do not start or message agents, commit, or push.
> Report back: **Done** (files), **Checked** (exact command and actual result), **Not tested**, **Needs**. Never report a check you did not run. Netlify, real webcams, and real printed photos are not available.

## Task briefs and definitions of done

### T1 opencv-js-expert
- **Edit:** `public/vision/layout.js` (copy contracts section 3 exactly; do it first), `classify.js`, `pipeline.js`; `tests/dev/opencv-js-expert/`.
- **Note:** `knowledge/opencv-js-expert/examples/02-grade-pipeline.js` has only had a syntax check and has **no orientation check**. `01-order-corners.js` orders by sum and difference and can be ambiguous on strongly rotated sheets. Do not assume either works.
- **Done when:** with the real opencv.js in a Chromium worker or page, generated sheets with perspective, uneven light, blur, and noise are read correctly at 0, 90, 180, and 270 degrees and at moderate tilt in between; blank, double, and faint marks classify per contracts 4.3; a hidden marker, a junk image, a mirrored sheet, and a sheet without the bar each give an `ok:false` result with the right reason; good and bad manual corners behave per 4.2; a filled sheet cannot yield extra "markers" that change the result; `liveHandles` is 0 on success, rejection, and a forced throw. Report per-case accuracy and every failure.

### T2 webassembly-expert
- **Edit:** `public/worker.js`, `public/worker-client.js`, `public/vendor/opencv-4.13.0/NOTICE.md` and `LICENSE` (new files); `tests/dev/webassembly-expert/`. Do not edit `public/vision/`.
- **Done when:** with the real opencv.js and a stub pipeline, ready is reported; a blocked `opencv.js` request ends in `failed` and `retry()` recovers; startup timeout works; `debugHang()` rejects with `job_timeout` and the new worker completes a later job; crash, busy, and stale-reply paths behave per contracts 5; the caller's pixels survive a job. Report load time, and state which license source was actually fetched.

### T3 indexeddb-expert
- **Edit:** `public/db.js`; `tests/dev/indexeddb-expert/`.
- **Done when:** in real Chromium, every function in contracts 6 works; Blobs survive a reload; a forced abort leaves neither result nor history row; blocked, versionchange, and lower-version (`version` error) cases behave as written; a quota failure gives `quota` (say if it could only be simulated); `resetAll` empties all four stores; CSV quoting and formula escaping are checked; invalid records are rejected.

### T4 ux-designer-apple-hig
- **Edit:** `docs/design/flows.md`.
- **Done when:** every flow (answer keys, upload, webcam, marker failure and manual placement, orientation failure, review and corrections, slider, save, results, delete, export, reset, offline, printable sheet) lists its empty, loading, success, error, and recovery states with exact wording; every state and error code in contracts 4 to 7 has a user-facing outcome; keyboard order, focus movement, and announcements are given. Flag contract problems instead of working around them. Consider: moving the slider can change a detected answer that already has a correction; the contract keeps the correction, so say how the user sees that.

### T5 netlify-deploy-expert
- **Edit:** `netlify.toml`, `docs/release.md`.
- **Done when:** the TOML parses, matches contracts 8, and `release.md` has deploy steps, the after-deploy checklist from `docs/04-netlify-deployment.md`, and rollback. Mark everything that needs a real deploy as not checked. The Netlify file-size concern in docs/04 is unresolved.

### T6 qa-test-engineer
- **Edit:** `tests/` (not `tests/dev/` or `tests/knowledge/`), `docs/test-report.md`.
- **Done when:** a test plan covers the T10 list; a sample generator that takes geometry from `docs/00-use-case.md`, **without importing `layout.js`**, writes at least 3 committed sample images with expected-answer files, including blank, double, unclear, and rotated cases, plus missing-marker and junk images. Samples are labelled computer-generated. State how expected answers were set (from what was drawn, never from grader output).

### T7 ui-designer-apple-liquid-glass (brief with the accepted `flows.md`)
- **Edit:** `docs/design/visual.md`, `public/styles/`.
- **Done when:** tokens and components cover every state in the flows, in light and dark, with reduced motion, reduced transparency, and a solid fallback; text contrast ratios are listed with how they were worked out; targets and focus rings are specified; layout works at phone width; no remote fonts or assets. This agent has no Bash, so rendering is unverified until QA screenshots.
- **T7R (ux):** report mismatches with the flows; edit nothing in the T7 files.

### T8 qa-test-engineer
- **Edit:** as T6. Do not fix application code.
- **Done when:** each of T1 to T5 is checked with QA's own tests, not the builder's: the real pipeline inside the real worker on QA's samples; the leak evidence in contracts 4.4 (both parts); worker recovery; database cases; flows against 00 and the contracts; config against contracts 8. Each defect has steps, expected, actual, and owner.

### T9 frontend-engineer (brief with accepted module reports and any contract changes)
- **Edit:** `public/index.html`, `app.js`, `ui/`, `sheet.html`, `how-it-works.html`, `resources.html`, `sw.js`; `tests/dev/frontend-engineer/`. Report needed changes to modules or styles instead of editing them.
- **Done when:** every version 1 item and rule in 00, plus contracts 3, 7, and 8, works over localhost with the real opencv.js: key create, edit, delete; upload; webcam (fake device only); manual markers by drag and keyboard; review and corrections; threshold slider without rerunning vision; processing time; save and results; export; reset; offline reload and grade; How it works and Resources pages. No console errors and no off-origin requests in the exercised flows.

### T10 qa-test-engineer
- **Done when:** run against the real app with the real opencv.js in headless Chromium, with real numbers and every failure: at least 3 samples against expected answers (matched out of total); blank, double, unclear; the save block on unclear; rotated sheets; missing marker; junk image; manual placement; slider; save then reload; delete; export contents; Reset app data (cancel and confirm); blocked, versionchange, and quota; offline reload then grade; blocked `opencv.js` then Retry; stuck-worker recovery; memory per contracts 4.4; keyboard-only run of the main flow; phone-width layout; fake-camera capture; the printable sheet rendered, then distorted and graded (catches layout drift); precache list against files; no off-origin requests; screenshots actually looked at, light and dark. `docs/test-report.md` lists as **not tested**: Netlify, real webcam, real printed photos, real phones, other browsers, screen readers, and anything else not run.

### T11 netlify-deploy-expert (brief with the QA report and the who-did-what text)
- **Edit:** `netlify.toml`, `docs/release.md`, `README.md`.
- **Done when:** README has what the app does, local run, Netlify deploy steps, test results copied from the QA report with its limits, license notes, and the who-did-what summary matching the handoff log. Nothing says the site is deployed. `knowledge/netlify-deploy-expert/examples/02-check-headers.cjs` is only a local stand-in. This agent runs on a small model; send anything unexpected back.

### T12 qa-test-engineer
- **Done when:** README claims match the evidence, the TOML parses, internal links resolve, and any test affected by changes after T10 has been rerun.

## Needed from the user (cannot be done by the team here)
1. Print `sheet.html` at 100%, fill copies, and photograph at least 3. Write down the intended answers **before** grading, and add photos and answers under `tests/`. 00 requires this for "done". Use made-up names.
2. Deploy to Netlify, then run the checklist in `docs/release.md`: headers, file upload size, worker ready, offline.
3. Test a real webcam over HTTPS in Chrome.
4. Push everything to `main` (course requirement), after review.

## Risks
- Thresholds (0.40 and 0.15) have only been tried on computer-drawn sheets. Real pencil, shadows, glare, and creases may need tuning.
- The 10.96 MB `opencv.js` is above the 10 MB figure in a Netlify forum recommendation cited in docs/04. No official limit was found. Test the deploy early.
