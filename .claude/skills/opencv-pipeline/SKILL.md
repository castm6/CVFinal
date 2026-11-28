---
name: opencv-pipeline
description: "Find the sheet markers, even out lighting, score bubbles, and tune thresholds on real photos. Use when building or tuning detection and cleanup."
---

# opencv-pipeline

Find the sheet markers, even out lighting, score bubbles, and tune thresholds on real photos.

## How
- Start from `docs/00-use-case.md` (layout and rules) and the pipeline in `docs/01-opencv-js-pipeline.md`; values are starting points.
- Accept only solid, convex, roughly square markers; otherwise return `found: false` so the app offers a retake or manual placement.
- Score darkness against nearby paper. Do not score from a small-block adaptive threshold: it hollows out filled bubbles.
- Never turn a doubtful mark into blank or an answer silently; return `unclear`.
- Tune on a fixed set of sample photos and record the parameters and results before and after.
- Confirm each function signature against the pinned build.

## Done when
Results on the sample set are recorded, including failures.
