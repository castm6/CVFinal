# CVFinal: Bubble Sheet Grader

Photograph a multiple-choice answer sheet and get it graded in the browser, with OpenCV.js (OpenCV compiled to WebAssembly) in a Web Worker, IndexedDB storage, and offline support. It is a static site: no server code and no API keys, and photos never leave the device.

**Status:** deployed on Netlify. Tested on computer-generated images and one real phone photo (see [docs/test-report.md](docs/test-report.md)). On that photo the app could not find the markers on its own, so they had to be placed by hand, and grading was then fixed using that photo's readings. Later retests of that sheet (double mark, blank row, lightly marked bubble) were read correctly, with the light mark counted as a normal answer, but automatic marker finding did not work on them at first, because a Netlify badge printed over one corner marker made it a rectangle. That was fixed late on Dec 4 and checked on three uploaded photos, which now find their markers automatically. Few real photos have been tested.

## Use it
1. Create an answer key (20 questions, A to D).
2. Print the answer sheet at 100% on US Letter and fill it in.
3. Upload a photo or use the camera, then grade. To grade a whole class, pick several photos at once (or use "Add more photos"): the app grades them all against the chosen key, saves every clean one with one tap, and lets you review the unclear or unreadable ones one by one. A batch holds up to 60 sheets. "Take several photos" keeps the camera open and adds each shot to the batch until you tap Done.
4. Review flagged answers, enter a name and save. Export scores as CSV or JSON.

Only this app's sheet is supported.

## Run locally
`python3 -m http.server 8000 -d public`, then open http://localhost:8000. Opening the file directly will not work.

## Deploy
Import this repo into Netlify, leave the build command empty, and publish `public`. Details and checks: [docs/release.md](docs/release.md).

## Tests
`python3 tests/make_samples.py`, `node tests/vision.test.cjs`, `node tests/app.test.cjs` (need Node, Playwright with Chromium, and Python with OpenCV). Results and limits: [docs/test-report.md](docs/test-report.md). On computer-generated samples, 160 of 160 answers matched after one fix. That is not accuracy on real photos.

## Who did what
| Who | What |
|---|---|
| Student | Chose the use case and directed the work |
| Main AI session (before the build) | Research, team of 10 agents, 25 skills, knowledge folders, switch to the grader |
| `orchestrator`, run as a separate agent | Build plan and module contracts, then stopped by a usage limit |
| Main AI session (build) | All app code, tests and docs, following the expert roles in one session |

**The other experts did not run as separate agents during the build, and QA was not independent.** Log: [docs/handoff-log.md](docs/handoff-log.md).

## Docs
[Plan](docs/00-use-case.md) · [Research](docs/README.md) · [Agent team](CLAUDE.md)

`opencv.js` is OpenCV 4.13.0, unmodified: [notice](public/vendor/opencv-4.13.0/NOTICE.md).
