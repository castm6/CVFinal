# Flows and states (as built)
| Flow | States and wording live in the app | Way forward on failure |
|---|---|---|
| Load grader | getting ready, ready, reading, restarting, failed | Retry |
| Answer keys | none yet, editing, missing questions listed, delete confirmation | fix and save, or cancel |
| Photo | upload, camera on, camera denied or missing, unreadable file | upload stays available |
| Grade | reading, graded, markers not found, markers mismatch, orientation unknown, timed out | retake, place markers (drag, tap, arrow keys), try again |
| Review | unclear blocks saving, corrections shown as changes, slider re-grades | choose A to D or no valid answer |
| Save | name required, saved, storage error | export and delete old results |
| Results | empty, list, view sheet, export, delete, reset | confirmations offer Cancel |

Moving the slider keeps manual corrections; the row shows both "Changed to" and what is detected now.
Not tested: screen readers.
