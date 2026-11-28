# Grading flow states (good example, [Design])
| State | What the person sees | Way forward |
|---|---|---|
| Loading engine | "Getting the grader ready" with a progress indicator; answer keys can still be edited | Retry after a timeout |
| No answer key | "Create an answer key first." | New answer key |
| Ready | Take photo and Choose file, with the chosen key's name | Either one |
| Camera denied | "Camera access is off. You can choose a photo instead." | Choose file |
| Grading | "Reading the sheet" and Cancel | Cancel returns to the photo |
| Markers not found | "Couldn't find all four black squares. Retake the photo or place them yourself." | Retake, or four handles plus nudge buttons |
| Needs review | "Check 2 unclear answers." Each is highlighted on the sheet | Choose A to D or blank for each |
| Result | Score, marked sheet, time taken, Save | Save or correct |
| Storage full | "Not enough space to save. Your result is still here." | Export, or manage results |

Why it is good: each state has plain wording and an exit, failure keeps the person's work, and a doubtful grade is never saved silently.
Basis: HIG feedback and loading pages (see docs/).
