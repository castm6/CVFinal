# Adaptive threshold

Source: <https://docs.opencv.org/3.4.20/d7/dd0/tutorial_js_thresholding.html>

Notes are paraphrased from the source (read 2026-11-27 through a tool that returns summaries or extracts). Check exact wording at the link.

## Notes
- `cv.adaptiveThreshold(src, dst, maxValue, adaptiveMethod, thresholdType, blockSize, C)`.
- `src` is 8-bit single-channel.
- `thresholdType` is `cv.THRESH_BINARY` or `cv.THRESH_BINARY_INV`.
- `blockSize` is an odd neighborhood size; `C` is subtracted from the mean or weighted mean.

## For this project [Design]
- Use it only to find the solid markers: `ADAPTIVE_THRESH_GAUSSIAN_C`, inverse binary, block 101, C 15. The method constant was not listed on the fetched page: confirm it in the pinned build.
- In our Python prototype, block 11 hollowed out filled bubbles (score 0.00). Score bubbles by darkness against nearby paper instead.
