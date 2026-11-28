---
name: opencv-pipeline
description: "Use grayscale, blur, Canny, contours, polygon approximation, and adaptive thresholding, and tune them on real photos. Use when building or tuning detection and cleanup."
---

# opencv-pipeline

Use grayscale, blur, Canny, contours, polygon approximation, and adaptive thresholding, and tune them on real photos.

## How
- Start from the pipeline in `docs/01-opencv-js-pipeline.md`; its parameter values are starting points.
- Detect on a downscaled copy; warp the full-size working image.
- Accept only convex four-point contours above a minimum area; otherwise return `found: false` so the app offers manual corners.
- Tune on a fixed set of sample photos and record the parameters and results before and after.
- Confirm each function signature against the pinned build.

## Done when
Results on the sample set are recorded, including failures.
