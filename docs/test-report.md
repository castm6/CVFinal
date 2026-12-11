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


## Update 2026-12-04: first real phone photo
The student graded one printed sheet from a phone on the live Netlify site. **Automatic marker finding failed (cause unknown; the original photo was not available), so the markers were placed by hand.** Then 18 of 20 rows came out "unclear", and the threshold slider did not help.
- **Cause found from screenshots:** the filled bubbles read 0.49 to 0.75, but empty bubbles read 0.14 to 0.18 because the printed outlines leaked in (hand-placed markers were slightly off the squares). The "unclear" floor was a fixed 0.15.
- **Fixes:** hand-placed points now snap to the nearest solid square; the unclear floor is the larger of 0.15 and the sheet's median reading plus 0.12.
- **Checks after the fix:** `tests/real-photo.test.cjs` (readings measured from that photo's screenshot, so this is a regression check on one photo, not accuracy): 20 of 20 answered, none unclear; the old rule fails it. `tests/vision.test.cjs`: 160 of 160 as before, and 4 sloppy-placement cases (points about 25 px off) 20 of 20 with snapping. `tests/app.test.cjs` passed on two clean runs after an earlier overlapping run failed 3 checks.
- **Still unknown:** why automatic marker finding failed on the real photo, whether the fix works on a new real photo, and how lighter pencil marks behave.


## Update 2026-12-04, late: student's real-photo retests on the live site (new version)
Reported by the student, with phone screenshots. Unconfirmed by an independent tester.
- The same real printed sheet photographed again with changes: a row with two bubbles filled, a row left blank, and one lightly marked bubble. The student reports the double mark and blank row were handled correctly and the lightly marked bubble was read as a normal answer (not flagged). Exact review flags per row were not confirmed.
- **Markers were still "placed by hand" in every screenshot.** Automatic marker finding has not worked on any real photo so far, and its cause is unknown.
- Not tested: pencil of medium lightness, other lighting, other phones, the camera button, other browsers.


## Update 2026-12-04, 11:55 pm: why automatic markers failed on real photos, and the fix
Found by running the real pipeline on three of the student's uploaded photos (three printed sheets).
- **Cause:** the printed sheet had Netlify's "Powered by Netlify" badge on top of the bottom-right marker, so that marker was a short gray rectangle. The detector only accepted square-ish shapes (side ratio 0.6 or more), so it never found the fourth marker. In one photo, dark filled bubbles then looked as big as the shrunken marker and made the search give up.
- **Fix:** accept side ratio 0.4 or more (the 4:1 orientation bar is still rejected), and if the normal pick is in doubt, choose the candidate nearest each photo corner. `read()` still checks the orientation bar and marker patches before any grade is shown.
- **Result on those three photos:** markers found automatically, and the answers read match what is visible in the photos (including one double mark and one unclear row). Before the fix: 0 of 3 found automatically.
- Regression: vision 160/160, 4 sloppy-placement cases, 220 repeated jobs flat heap, real-photo readings, and 20 end-to-end app checks all still pass. Service worker cache bumped to v3.
- Not tested: the photos themselves are not in the repo, so this exact case has no automated test. Other phones, other printers, and printing without the badge.


## Update 2026-12-11: batch grading
- New: select several photos at once; grade all against one key; save all that need no review; open any flagged or unreadable sheet in the normal review screen. Photos are decoded one at a time and only the file is kept, so memory stays flat; a batch holds up to 60 sheets.
- Automated check (tests/app.test.cjs, "batch" step): four sample photos are graded together (2 ready, 1 needs review, 1 unreadable), the ready ones are saved in one tap, the flagged one is reviewed and saved with its name prefilled from the file name, and a single extra photo joins the batch. All 21 end-to-end steps pass, and a phone-width screenshot shows no sideways scroll.
- A bug found while building it: a helper was declared too low in app.js, which broke the single-photo flow at startup. The existing tests caught it; fixed before release.
- Not tested: batches of many real phone photos, selecting several photos in a real phone's photo picker, memory on a low-end phone with 60 large photos, and the live site after deploy.

- Camera "Take several photos" mode: the camera stays open, each shot joins the batch, Done releases it. Checked with Chromium's fake camera (three shots, track still live between shots, ended after Done); all 22 end-to-end steps pass. Not tested on a real phone camera.
