# cv.Mat, MatVector, and delete()

Source: <https://docs.opencv.org/4.x/de/d06/tutorial_js_basic_ops.html>
Source: <https://emscripten.org/docs/porting/connecting_cpp_and_javascript/embind.html>
Source: <https://docs.opencv.org/3.4/df/d24/tutorial_js_image_display.html>

Notes are paraphrased from the source (read 2026-11-27 through a tool that returns summaries or extracts). Check exact wording at the link.

## Notes
- Call `delete()` on every Mat and MatVector you no longer need, including Mats obtained with `MatVector.get(i)`.
- Embind objects must be explicitly deleted; finalizers are not guaranteed to run. Use `try ... finally`.
- `data32S` reads 32-bit integer data. `mat_clone()` makes a deep copy; the page warns `clone()` may be shallow.
- `cv.imread` takes a canvas or `img` element and returns RGBA. `cv.imshow` draws a Mat to a canvas.
