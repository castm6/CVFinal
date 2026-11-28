# 1. OpenCV.js functions and loading

## What OpenCV.js is
A JavaScript binding for a selected subset of OpenCV, compiled with Emscripten to asm.js or WebAssembly. The tutorials mainly target OpenCV 3.x.
Sources: [4.13.0 intro](https://docs.opencv.org/4.13.0/df/d0a/tutorial_js_intro.html), [4.x tutorial root](https://docs.opencv.org/4.x/d5/d10/tutorial_js_root.html)

## Pipeline [Design]
Parameter values are starting points to tune on real photos.

| # | Step | Call | Starting values |
|---|---|---|---|
| 1 | Read pixels | `cv.imread` (page) or `cv.matFromImageData` (worker) | RGBA |
| 2 | Downscale a copy for detection | `cv.resize` | long side about 800 px; keep the scale |
| 3 | Grayscale | `cv.cvtColor` | `cv.COLOR_RGBA2GRAY` |
| 4 | Denoise | `cv.GaussianBlur` | `new cv.Size(5, 5)`, sigma 0 |
| 5 | Edges | `cv.Canny` | 75 and 200 |
| 6 | Close gaps | `cv.dilate` | 3x3 kernel |
| 7 | Contours | `cv.findContours` | `RETR_LIST`, `CHAIN_APPROX_SIMPLE` |
| 8 | Pick the page | `cv.arcLength`, `cv.approxPolyDP`, `cv.contourArea`, `cv.isContourConvex` | epsilon 0.02 x perimeter; largest convex 4-point shape above a minimum area |
| 9 | Order corners | plain JavaScript | TL, TR, BR, BL; scale back to full size |
| 10 | Flatten | `cv.getPerspectiveTransform`, `cv.warpPerspective` | size from longest opposite edges |
| 11 | Black and white | `cv.cvtColor`, `cv.adaptiveThreshold` | Gaussian, binary, block 21, C 10 |
| 12 | Show | `cv.imshow` (page) | canvas |

If step 8 finds nothing, show four draggable corners, starting at the image edges.

## Function notes
### imread and imshow
`imread` takes a canvas or `img` element and returns an RGBA Mat. `imshow` draws a Mat to a canvas. 8-bit data is shown unchanged; other depths are scaled.
Source: [image display (3.4)](https://docs.opencv.org/3.4/df/d24/tutorial_js_image_display.html)

**[Verify]** Workers have no DOM, so send `ImageData` in, call `cv.matFromImageData`, and send pixels back rather than calling `imread`/`imshow` there.

### Canny and adaptiveThreshold
`cv.Canny(image, edges, threshold1, threshold2, apertureSize = 3, L2gradient = false)`, with 8-bit input. Source: [Canny (3.4.20)](https://docs.opencv.org/3.4.20/d7/de1/tutorial_js_canny.html)

`cv.adaptiveThreshold(src, dst, maxValue, adaptiveMethod, thresholdType, blockSize, C)`, with 8-bit single-channel input, a binary or inverse-binary type, and an odd block size. Source: [thresholding (3.4.20)](https://docs.opencv.org/3.4.20/d7/dd0/tutorial_js_thresholding.html). The method constant below was not listed on that page: **[Verify]** it.

### cvtColor and GaussianBlur [Verify]
No OpenCV.js reference page for these two was retrieved. Expected forms, shown with the calls above:
```js
cv.cvtColor(src, gray, cv.COLOR_RGBA2GRAY);
cv.GaussianBlur(gray, blur, new cv.Size(5, 5), 0);
cv.Canny(blur, edges, 75, 200);
cv.adaptiveThreshold(gray, bw, 255, cv.ADAPTIVE_THRESH_GAUSSIAN_C,
                     cv.THRESH_BINARY, 21, 10); // 8-bit gray input, odd block size
```

### findContours
`cv.findContours(image, contours, hierarchy, mode, method, offset)`. The input is 8-bit, single-channel; non-zero pixels count as foreground. `CHAIN_APPROX_SIMPLE` drops redundant points.
Source: [contours (5.0)](https://docs.opencv.org/5.0/js_tutorials/js_imgproc/js_contours/js_contours_begin/js_contours_begin.html)

### Contour features
`cv.arcLength(curve, closed)`, `cv.approxPolyDP(curve, approxCurve, epsilon, closed)`, `cv.contourArea(contour, oriented)`, `cv.isContourConvex(contour)`. `epsilon` is the maximum distance from the original curve.
Source: [contour features (5.x)](https://docs.opencv.org/5.x/dc/dcf/tutorial_js_contour_features.html)

### Perspective warp
`cv.getPerspectiveTransform(src, dst)` takes four matching points (no three collinear). `cv.warpPerspective(src, dst, M, dsize, flags, borderMode, borderValue)` applies the 3x3 matrix and produces an image of size `dsize`.
Source: [geometric transformations (3.4.20)](https://docs.opencv.org/3.4.20/dd/d52/tutorial_js_geometric_transformations.html)

**[Verify]** Build the point Mats with `cv.matFromArray(4, 1, cv.CV_32FC2, [x0,y0, x1,y1, x2,y2, x3,y3])`.

Corner ordering [Design]: smallest `x+y` is TL, largest is BR; largest `x-y` is TR, smallest is BL. This can fail near 45 degrees of rotation, so check the four results are distinct.

### Reading points and MatVector
Integer point data is read from `data32S`. Delete Mats, MatVectors, and each Mat obtained with `MatVector.get(i)`.
Source: [basic operations (4.x)](https://docs.opencv.org/4.x/de/d06/tutorial_js_basic_ops.html)

## Loading and readiness
- Get `opencv.js` from the release docs zip, the hosted copy, or build it. Source: [Using OpenCV.js (4.x)](https://docs.opencv.org/4.x/d0/d84/tutorial_js_usage.html)
- Define `Module.onRuntimeInitialized` **before** the script loads. A script `onload` only means the file arrived.
- The [5.0 page](https://docs.opencv.org/5.0/js_tutorials/js_setup/js_usage/js_usage.html) also says `cv` is a Promise and should be awaited. Behavior may differ by build, so **test the pinned file**.

For the worker version, see [file 02](02-wasm-memory-workers.md). Keep the Scan button disabled until the worker reports ready, and show an error if that takes too long. [Design]

## Input: upload and webcam
- `getUserMedia` needs a secure context (HTTPS or localhost). Handle at least `NotAllowedError`, `NotFoundError`, and `NotReadableError`. The promise may never settle if the user ignores the prompt. Stop tracks with `track.stop()`. Source: [MDN getUserMedia](https://developer.mozilla.org/docs/Web/API/MediaDevices/getUserMedia)
- [Design] Prefer the rear camera (`facingMode: "environment"`), capture a frame to a canvas, and keep file upload as the fallback.
- [Verify] Check that photo orientation is correct after decoding, and that HEIC uploads fail with a clear message where unsupported.
- [Design] Cap the working image (for example, long side 2500 px) to limit memory.

## Other reference
A third-party [Dynamsoft scanner walkthrough](https://www.dynamsoft.com/codepool/web-document-scanner-with-opencvjs.html) uses grayscale, blur, Otsu threshold, largest contour, then warp. [Design] Try Otsu as a fallback when Canny fails.
