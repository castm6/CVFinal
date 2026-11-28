# Contours and polygon approximation

Source: <https://docs.opencv.org/5.0/js_tutorials/js_imgproc/js_contours/js_contours_begin/js_contours_begin.html>
Source: <https://docs.opencv.org/5.x/dc/dcf/tutorial_js_contour_features.html>

Notes are paraphrased from the source (read 2026-11-27 through a tool that returns summaries or extracts). Check exact wording at the link.

## Notes
- `cv.findContours(image, contours, hierarchy, mode, method, offset)`; input is 8-bit single-channel and non-zero pixels are foreground.
- `CHAIN_APPROX_SIMPLE` drops redundant points.
- `cv.arcLength(curve, closed)`, `cv.approxPolyDP(curve, approxCurve, epsilon, closed)`, `cv.contourArea(contour, oriented)`, `cv.isContourConvex(contour)`.
