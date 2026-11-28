# Smart Document Scanner: research notes

Context for the agent team that will build the app. Researched 2026-11-27.

## The app
Upload a photo of a receipt or page, or capture one with the webcam. The app finds the page edges, flattens it with a perspective warp, turns it into a black-and-white scan, and saves it to a library that survives a page refresh. It runs 100% in the browser with OpenCV.js (OpenCV compiled to WebAssembly), stores data in IndexedDB, and **must be deployed on Netlify as a static site**.

## Index
| File | Topic |
|---|---|
| [01-opencv-js-pipeline.md](01-opencv-js-pipeline.md) | Functions, scan pipeline, loading and readiness, webcam |
| [02-wasm-memory-workers.md](02-wasm-memory-workers.md) | WebAssembly speed, `cv.Mat` cleanup, Web Worker |
| [03-indexeddb-storage.md](03-indexeddb-storage.md) | Schema, versions, transactions, quotas |
| [04-netlify-deployment.md](04-netlify-deployment.md) | Serving `opencv.js`, size, MIME types, caching |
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
6. Always offer manual corner adjustment when edge detection fails.
7. IndexedDB: handle `blocked`, `versionchange`, and quota errors from the first version.

## Open items (do these first)
- [ ] Download `opencv.js` 4.13.0 and measure raw and compressed size. It could not be downloaded during research.
- [ ] Check whether that file embeds the Wasm or needs a separate `.wasm` file.
- [ ] Prove it loads and signals readiness inside a Web Worker.
- [ ] Confirm signatures for `cvtColor`, `GaussianBlur`, `matFromImageData`, and check all calls against the pinned build.
- [ ] After the first Netlify deploy, check response headers.

## Pages that could not be read
- The requested 4.13.0 [tutorial root](https://docs.opencv.org/4.13.0/d5/d10/tutorial_js_root.html) failed. The [4.x root](https://docs.opencv.org/4.x/d5/d10/tutorial_js_root.html) and [4.13.0 introduction](https://docs.opencv.org/4.13.0/df/d0a/tutorial_js_intro.html) loaded.
- The 4.13.0 image processing index failed. Dedicated OpenCV.js pages for color conversion and blur were not retrieved. Canny and thresholding were later read from 3.4.20 pages.
- Contours and geometric transformations were read from other doc versions (5.0, 5.x, 3.4.20), noted in file 01.
