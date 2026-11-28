---
name: mat-memory-safety
description: "Delete every Mat and MatVector on all code paths and check that memory levels off. Use when code creates or receives OpenCV objects."
---

# mat-memory-safety

Delete every Mat and MatVector on all code paths and check that memory levels off.

## How
- Track every `cv.Mat` and `cv.MatVector`, including each result of `MatVector.get(i)`.
- Delete them in `finally`.
- Never return a Mat or a view into Wasm memory from a scoped helper; copy pixels into a new typed array first.
- Check with repeated runs: memory should level off, and the count of created and deleted objects should match.

## Done when
All paths, including thrown errors, delete everything they created.
