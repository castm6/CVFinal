# Scan flow states (good example, [Design])
| State | What the person sees | Way forward |
|---|---|---|
| Loading engine | "Getting the scanner ready" with a progress indicator; upload preview still works | Retry after a timeout |
| Ready | Take photo and Choose file | Either one |
| Camera denied | "Camera access is off. You can choose a photo instead." | Choose file |
| Scanning | "Finding page edges" and Cancel | Cancel returns to the photo |
| No page found | "Couldn't find the page edges. Set the corners yourself." | Four corner handles plus nudge buttons |
| Result | Preview, Save, Adjust corners | Save or adjust |
| Storage full | "Not enough space to save. Your scan is still here." | Download, or manage library |

Why it is good: each state has plain wording and an exit, and failure keeps the person's work.
Basis: HIG feedback and loading pages (see docs/).
