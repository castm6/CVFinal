# Loading opencv.js

Source: <https://docs.opencv.org/4.x/d0/d84/tutorial_js_usage.html>
Source: <https://docs.opencv.org/5.0/js_tutorials/js_setup/js_usage/js_usage.html>

Notes are paraphrased from the source (read 2026-11-27 through a tool that returns summaries or extracts). Check exact wording at the link.

## Notes
- Get `opencv.js` from a release docs zip, the hosted copy, or your own build.
- Load it with a `<script>` tag, synchronously or with `async`.
- Define `Module.onRuntimeInitialized` before the script loads; a script `onload` only means the file arrived.
- The 5.0 page also treats `cv` as a Promise to await. Test which behavior the pinned file has.
