# Test report (2026-11-28)

**Who tested:** the same session that wrote the code. There was **no independent QA agent**.
**Where:** headless Chromium, local server, the real OpenCV.js 4.13.0.
**Images:** computer-generated (`tests/make_samples.py`). **No real photo or real paper was tested.**

## Vision: `node tests/vision.test.cjs`
- 13 samples: 8 gradeable, 5 that must be rejected. All 13 behaved as expected.
- 160 of 160 answers matched on the gradeable samples, including blank, double, unclear, rotations of 90, 180 and 270 degrees, a 20 degree tilt, a steep angle with shading, and medium grey marks.
- **Failure found and fixed:** the steep-angle sample was first rejected (140 of 160). The marker size check was too strict, so the allowed area ratio went from 3 to 6. Because the check was tuned on that sample, it is not independent evidence for steep photos.
- Manual markers gave the same scores; wrong points gave no grade.
- 220 jobs in one worker: Wasm heap 128 MiB at jobs 1, 110 and 220, and the pipeline reported no live handles. A flat heap and a self-count do not prove there is no small leak.

## App: `node tests/app.test.cjs`
20 of 20 checks passed on the first full run: keys, review and save block, corrections, slider without re-running vision, reload persistence, CSV and JSON export, rejected photos, rotated sheet, manual markers (tap and keyboard), stuck-worker restart, fake webcam, the printable sheet filled and distorted (20 of 20, one printed page), phone width, keyboard-only grading, offline reload and grading with the server stopped, delete and Reset app data, blocked `opencv.js` and Retry, newer-version and version-change handling, a **simulated** quota error, no page errors or off-site requests, and the offline file list.

Screenshots reviewed: desktop light, phone dark, printable sheet. This found the phone navigation covering content; it was then restyled.

## Not tested
Netlify deployment and headers; real printed photos, pencil, erasures, glare, creases or hard shadows; a real webcam; real phones; other browsers; screen readers; automated accessibility scan; contrast measurements; mouse or touch **dragging** of marker handles; a real full disk; the on-screen "close other tabs" blocked message; EXIF-rotated and HEIC files.
