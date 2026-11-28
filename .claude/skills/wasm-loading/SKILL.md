---
name: wasm-loading
description: "Load opencv.js and any .wasm file, detect readiness, and handle load failure. Use when loading OpenCV.js or any Wasm."
---

# wasm-loading

Load opencv.js and any .wasm file, detect readiness, and handle load failure.

## How
- Set the readiness callback before loading the script.
- Handle both a callback-style build and a build where `cv` is a Promise until the pinned build's behavior is proven.
- Add a startup timeout, an error message, and Retry.
- If a separate `.wasm` file exists, it must be served as `application/wasm`.

## Done when
Ready and failed-load paths were both exercised.
