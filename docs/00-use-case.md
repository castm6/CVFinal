# 0. The app: Bubble Sheet Grader

Take or upload a photo of a multiple-choice answer sheet. The app finds the sheet, flattens it, reads the filled bubbles, scores them against a saved answer key, and keeps every result in the browser. This replaces the earlier Smart Document Scanner idea (chosen 2026-11-28).

Everything here is [Design] unless a source is linked. Numbers are starting values.

## Who it is for
A teacher or tutor checking short quizzes without a scanner or an account.

## Version 1 scope
- **One sheet layout that we design**, with a printable blank. Other companies' sheets are not supported.
- 20 questions, choices A to D, one correct choice each.
- Create, name, edit and delete answer keys.
- Upload a photo or use the webcam.
- Show the flattened sheet with each answer marked on it, the score, and processing time.
- Flag **blank**, **double** and **unclear** answers. The user reviews and can correct them before saving.
- Save results with a student or sheet name and date; export them as a file.
- **Reset app data** button with a confirmation.
- Fill-threshold slider, offline reopen, How it works page, Resources page.

Not in version 1: reading handwritten names or ID numbers, custom layouts, multi-page tests, accounts.

## Sheet layout (850 x 1100 units, US Letter shape)
| Part | Position |
|---|---|
| Four solid black square markers, 40 units | centres (60,60), (790,60), (790,1040), (60,1040) |
| Orientation bar beside the top-left marker | x 110 to 230, y 45 to 75 |
| Bubbles, radius 14, thin outline | x = 260 + 90 x choice, y = 180 + 42 x question |

The page code and the vision code must read these numbers from one shared layout file, so the printed sheet and the grader cannot drift apart. Question numbers and choice letters must stay outside the sampled circles. Print at 100% with all four markers visible.

## Rules for a result
| Case | Result |
|---|---|
| Exactly one bubble at or above the fill threshold, none in between | that choice |
| No bubble reaches the lower "unclear" limit | blank |
| Two or more filled, none in between | double |
| Any bubble between the unclear limit and the fill threshold | unclear |

- Blank and double score zero unless the user corrects them.
- A sheet with unclear answers cannot be saved as final until each is reviewed.
- Save what the app detected **and** any manual correction, so a changed grade is visible.
- If the four markers are not found, ask for a new photo or let the user place the four marker centres by dragging or with the keyboard. Never guess a grade.
- If the orientation bar does not match, say so and ask for a new photo.

## Course requirements to keep
From the class [exam guide](https://cvfinal-doc-scanner.netlify.app/guide/), as shared by the student:
- Live on Netlify and working in Chrome; the OpenCV.js work is visible.
- `opencv.js` loads once, heavy work runs in a Web Worker, every Mat is deleted.
- Results persist in IndexedDB, with a **Reset app data** button.
- A Resources page linking every source, including official docs, the GitHub repo and the guide.
- `docs/`, `.claude/agents`, `.claude/skills` and `knowledge/` in the repo.
- The app is built by asking the orchestrator, with a summary of who did what (`docs/handoff-log.md` and the README).
- Everything pushed to `main`.

## Done means
Works on the live Netlify site in Chrome; at least 3 real photos of printed sheets in the repo with expected answers; QA reports how many answers matched and every failure.
