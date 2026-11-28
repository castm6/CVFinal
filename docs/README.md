# Bubble Sheet Grader: research notes

Context for the agent team that will build the app. Researched 2026-11-27; switched from the Smart Document Scanner and updated 2026-11-28.

## The app
Photograph or upload a multiple-choice answer sheet. The app finds and flattens it with OpenCV.js (OpenCV compiled to WebAssembly), reads the filled bubbles, scores them against a saved answer key, and keeps results in IndexedDB. It runs 100% in the browser and **must be deployed on Netlify as a static site**.

## Index
| File | Topic |
|---|---|
| [00-use-case.md](00-use-case.md) | What we are building: scope, sheet layout, grading rules |
| [01-opencv-js-pipeline.md](01-opencv-js-pipeline.md) | Functions, grading pipeline, loading and readiness, webcam |
| [02-wasm-memory-workers.md](02-wasm-memory-workers.md) | WebAssembly speed, `cv.Mat` cleanup, Web Worker |
| [03-indexeddb-storage.md](03-indexeddb-storage.md) | Schema, versions, transactions, quotas, reset and export |
| [04-netlify-deployment.md](04-netlify-deployment.md) | Serving `opencv.js`, size, MIME types, caching, offline |
| [05-hangs-and-devtools.md](05-hangs-and-devtools.md) | Why the app can hang and how to recover |
| [expert-roster.md](expert-roster.md) | Agent team, skills, and ownership |
| [agent-brains.md](agent-brains.md) | Names, models, and personalities |

## Evidence labels
- **No label:** based on the sources linked in that section. Pages were read through a tool that returns summaries or extracts, so check exact wording at the link.
- **[Design]:** our recommendation, not a documented requirement.
- **[Verify]:** background knowledge or a secondhand claim that was not confirmed. Test it before relying on it.

All code is a **sketch that has not been run**.

## Decisions to start from [Design]
1. Pin one OpenCV.js version (4.13.0) and serve it from the same Netlify site.
2. Run all OpenCV work in one classic Web Worker. Use a single-threaded build.
3. Pass `ImageData` to the worker; use `cv.matFromImageData`, not `cv.imread`.
4. Delete every Mat and MatVector in `finally`.
5. Give each worker job a timeout; on timeout, `terminate()` and start a new worker.
6. When marker detection fails, offer a retake or manual marker placement; never guess a grade.
7. IndexedDB: handle `blocked`, `versionchange`, and quota errors from the first version.

## Open items (do these first)
- [ ] Download `opencv.js` 4.13.0 and measure raw and compressed size. It could not be downloaded during research.
- [ ] Check whether that file embeds the Wasm or needs a separate `.wasm` file.
- [ ] Prove it loads and signals readiness inside a Web Worker.
- [ ] Check every call listed under "Calls to confirm" in file 01 against the pinned build.
- [ ] Print the sheet, photograph at least 3 filled copies, and measure grading accuracy.
- [ ] After the first Netlify deploy, check response headers.

## Pages that could not be read
- The requested 4.13.0 [tutorial root](https://docs.opencv.org/4.13.0/d5/d10/tutorial_js_root.html) failed. The [4.x root](https://docs.opencv.org/4.x/d5/d10/tutorial_js_root.html) and [4.13.0 introduction](https://docs.opencv.org/4.13.0/df/d0a/tutorial_js_intro.html) loaded.
- The 4.13.0 image processing index failed. A dedicated OpenCV.js page for color conversion was not retrieved. Thresholding was later read from a 3.4.20 page.
- Contours and geometric transformations were read from other doc versions (5.0, 5.x, 3.4.20), noted in file 01.
