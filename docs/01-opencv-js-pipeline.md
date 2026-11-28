# 1. OpenCV.js functions and loading

## What OpenCV.js is
A JavaScript binding for a selected subset of OpenCV, compiled with Emscripten to asm.js or WebAssembly. The tutorials mainly target OpenCV 3.x.
Sources: [4.13.0 intro](https://docs.opencv.org/4.13.0/df/d0a/tutorial_js_intro.html), [4.x tutorial root](https://docs.opencv.org/4.x/d5/d10/tutorial_js_root.html)

## Grading pipeline [Design]
Layout numbers come from [00-use-case.md](00-use-case.md). Values are starting points to tune on real photos.

| # | Step | Call | Starting values |
|---|---|---|---|
| 1 | Read pixels | `cv.matFromImageData` (worker) | RGBA, long side capped |
| 2 | Grayscale | `cv.cvtColor` | `cv.COLOR_RGBA2GRAY` |
| 3 | Make dark shapes stand out | `cv.adaptiveThreshold` | Gaussian, **inverse** binary, block 101, C 15 |
| 4 | Contours | `cv.findContours` | `RETR_LIST`, `CHAIN_APPROX_SIMPLE` |
| 5 | Find markers | `cv.approxPolyDP`, `cv.contourArea`, `cv.isContourConvex`, `cv.boundingRect` | solid, convex, 4 points, roughly square |
| 6 | Order marker centres | plain JavaScript | TL, TR, BR, BL |
| 7 | Flatten | `cv.getPerspectiveTransform`, `cv.warpPerspective` | to the 850 x 1100 layout |
| 8 | Check orientation | sample the bar position | try the four rotations; exactly one must match |
| 9 | Even out lighting | `cv.dilate`, `cv.blur`, divide | paper estimate, 41 x 41 |
| 10 | Score each bubble | mean darkness in a circle of radius 9 | 0 white to 1 black |
| 11 | Classify | plain JavaScript | filled at 0.40, unclear from 0.15 |

The threshold slider changes step 11 only, so it can re-grade without running the vision steps again.

## What the prototype showed
[`03-pipeline-check.py`](../knowledge/opencv-js-expert/examples/03-pipeline-check.py) runs the idea in Python OpenCV 5.0.0 on **computer-drawn** sheets with perspective, uneven light, blur and noise. It is not OpenCV.js and uses no real photo.

- 20 of 20 answers matched on one sheet with dark marks, including one blank and one double.
- **Adaptive threshold with block 11 hollowed out the filled bubbles:** filled bubbles scored 0.00, the same as empty ones. The block was smaller than the bubble, so do not score bubbles that way.
- **A global Otsu threshold read lighter marks (grey 160 and 190) as empty,** so they would be called blank with no warning.
- With darkness compared against nearby paper, marks at grey 160, 190 and 215 were flagged **unclear**.

Not tested: shadows with hard edges, creases, glare, motion blur, real pencil, erasures, ticks or crosses, sheets rotated 90 or 180 degrees (step 8 is not in the prototype), and photos of other things.

## Function notes
### Pixels in and out
`imread` takes a canvas or `img` element and returns an RGBA Mat; `imshow` draws a Mat to a canvas. Source: [image display (3.4)](https://docs.opencv.org/3.4/df/d24/tutorial_js_image_display.html)

**[Verify]** Workers have no DOM, so send `ImageData` in, call `cv.matFromImageData`, and send pixels back rather than calling `imread`/`imshow` there.

### Thresholds
`cv.threshold(src, dst, thresh, maxval, type)` and `cv.adaptiveThreshold(src, dst, maxValue, adaptiveMethod, thresholdType, blockSize, C)`. Adaptive input is 8-bit single-channel, the type is binary or inverse binary, and the block size is odd. Source: [thresholding (3.4.20)](https://docs.opencv.org/3.4.20/d7/dd0/tutorial_js_thresholding.html). That page does not list the method constants: **[Verify]** `cv.ADAPTIVE_THRESH_GAUSSIAN_C`.

Otsu picks one global threshold from the histogram. It is designed for two-peak images and does not handle uneven lighting. Source: [thresholding (Python tutorial)](https://docs.opencv.org/4.x/d7/d4d/tutorial_py_thresholding.html)

### findContours and shape features
`cv.findContours(image, contours, hierarchy, mode, method, offset)`: 8-bit single-channel input, non-zero is foreground. Source: [contours (5.0)](https://docs.opencv.org/5.0/js_tutorials/js_imgproc/js_contours/js_contours_begin/js_contours_begin.html)

`cv.arcLength`, `cv.approxPolyDP`, `cv.contourArea`, `cv.isContourConvex`. Source: [contour features (5.x)](https://docs.opencv.org/5.x/dc/dcf/tutorial_js_contour_features.html). `boundingRect` is described in the [Python contour features page](https://docs.opencv.org/4.x/dd/d49/tutorial_py_contour_features.html).

### Perspective warp
`cv.getPerspectiveTransform(src, dst)` takes four matching points; `cv.warpPerspective(src, dst, M, dsize, flags, borderMode, borderValue)` applies the matrix. Source: [geometric transformations (3.4.20)](https://docs.opencv.org/3.4.20/dd/d52/tutorial_js_geometric_transformations.html)

### Calls to confirm [Verify]
Check these in the pinned build before relying on them: `cvtColor`, `matFromImageData`, `matFromArray` with `CV_32FC2`, `boundingRect`, `mean` with a mask, `countNonZero`, `getStructuringElement`, `dilate`, `blur`, `divide`. The [core reference](https://docs.opencv.org/4.x/d2/de8/group__core__array.html) lists `countNonZero` and `mean`, but is not an OpenCV.js page.

### Reading points and MatVector
Integer point data is read from `data32S`. Delete Mats, MatVectors, and each Mat obtained with `MatVector.get(i)`.
Source: [basic operations (4.x)](https://docs.opencv.org/4.x/de/d06/tutorial_js_basic_ops.html)

## Loading and readiness
- Get `opencv.js` from the release docs zip, the hosted copy, or build it. Source: [Using OpenCV.js (4.x)](https://docs.opencv.org/4.x/d0/d84/tutorial_js_usage.html)
- Define `Module.onRuntimeInitialized` **before** the script loads. A script `onload` only means the file arrived.
- The [5.0 page](https://docs.opencv.org/5.0/js_tutorials/js_setup/js_usage/js_usage.html) also says `cv` is a Promise and should be awaited. Behavior may differ by build, so **test the pinned file**.

For the worker version, see [file 02](02-wasm-memory-workers.md). Keep the Grade button disabled until the worker reports ready, and show an error if that takes too long. [Design]

## Input: upload and webcam
- `getUserMedia` needs a secure context (HTTPS or localhost). Handle at least `NotAllowedError`, `NotFoundError`, and `NotReadableError`. The promise may never settle if the user ignores the prompt. Stop tracks with `track.stop()`. Source: [MDN getUserMedia](https://developer.mozilla.org/docs/Web/API/MediaDevices/getUserMedia)
- [Design] Prefer the rear camera (`facingMode: "environment"`), capture a frame to a canvas, and keep file upload as the fallback.
- [Verify] Check that photo orientation is correct after decoding, and that HEIC uploads fail with a clear message where unsupported.
- [Design] Cap the working image (for example, long side 2500 px) to limit memory.
