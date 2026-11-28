# Canny edge detection

Source: <https://docs.opencv.org/3.4.20/d7/de1/tutorial_js_canny.html>

Notes are paraphrased from the source (read 2026-11-27 through a tool that returns summaries or extracts). Check exact wording at the link.

## Notes
- `cv.Canny(image, edges, threshold1, threshold2, apertureSize = 3, L2gradient = false)`.
- `image` is 8-bit input; `edges` is a single-channel 8-bit map of the same size.
- The two thresholds drive hysteresis.

## For this project [Design]
- Not in the current grading pipeline, which finds solid markers. Keep as a reference for a page-edge fallback.
