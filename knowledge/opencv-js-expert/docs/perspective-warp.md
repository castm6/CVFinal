# Perspective warp

Source: <https://docs.opencv.org/3.4.20/dd/d52/tutorial_js_geometric_transformations.html>

Notes are paraphrased from the source (read 2026-11-27 through a tool that returns summaries or extracts). Check exact wording at the link.

## Notes
- `cv.getPerspectiveTransform(src, dst)` uses four matching points; no three may be collinear.
- `cv.warpPerspective(src, dst, M, dsize, flags, borderMode, borderValue)`: `M` is 3x3 `CV_64FC1`; output has size `dsize` and the source type.
