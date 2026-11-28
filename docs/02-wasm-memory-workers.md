# 2. WebAssembly, memory, and Web Workers

## Why WebAssembly helps
- A compact, low-level binary format that is a compile target for C and C++. It aims for near-native speed using common hardware features.
- It runs sandboxed under the browser's usual security rules.
- Memory is a growable linear byte buffer. Wasm cannot touch the DOM directly.
- A compiled Module is stateless and can be shared with workers by `postMessage`; each context makes its own Instance.

Sources: [webassembly.org](https://webassembly.org/), [MDN concepts](https://developer.mozilla.org/en-US/docs/WebAssembly/Guides/Concepts)

"Near-native" is not a guarantee for this app. SIMD and threads are [build options](https://docs.opencv.org/4.x/d4/da1/tutorial_js_setup.html) (`--simd`, `--threads`); don't assume a prebuilt file has them. **Wasm does not move work off the main thread.** A long OpenCV call on the page still freezes it.

## Why every cv.Mat must be deleted
A `cv.Mat` is a JavaScript handle to a C++ object in Wasm memory. Emscripten's Embind requires objects created from JavaScript, and objects returned by value from C++, to be explicitly deleted. Finalizers are not guaranteed to run, so garbage collection can't be relied on. Use `try ... finally`.
Source: [Embind memory management](https://emscripten.org/docs/porting/connecting_cpp_and_javascript/embind.html#memory-management)

Leaked objects make the Wasm heap keep growing. When memory grows, old `ArrayBuffer` views become invalid, so copy results out before deleting or making more calls.
Source: [web.dev memory debugging](https://web.dev/articles/webassembly-memory-debugging)

```js
function withMats(fn) {
  const owned = [];
  const track = (obj) => { owned.push(obj); return obj; };
  try { return fn(track); }
  finally { owned.reverse().forEach((o) => o.delete()); }
}
```
Track Mats, MatVectors, and every `contours.get(i)` result. `fn` must be synchronous and return plain JavaScript data, not a Mat.

## Web Worker
- `importScripts()` loads scripts synchronously in a classic worker.
- Transferring an `ArrayBuffer` is zero-copy; the sender can no longer use it.
- `worker.terminate()` kills the worker immediately. Runtime errors reach `worker.onerror`.

Source: [MDN Using Web Workers](https://developer.mozilla.org/en-US/Web/API/Web_Workers_API/Using_web_workers)

```js
// worker.js (sketch, not run)
let ready = false;
self.Module = { onRuntimeInitialized() { markReady(); } };
importScripts('/vendor/opencv-4.13.0/opencv.js');
// Some builds expose cv as a Promise. Test which path your file takes.
if (self.cv instanceof Promise) self.cv.then((m) => { self.cv = m; markReady(); });
else if (self.cv && self.cv.Mat) markReady();

function markReady() {
  if (ready) return;
  ready = true;
  postMessage({ type: 'ready' });
}

onmessage = ({ data }) => {
  const { id, imageData } = data;
  try {
    const result = grade(imageData); // uses withMats, returns {buffer, width, height, scores}
    postMessage({ type: 'done', id, result }, [result.buffer]);
  } catch (err) {
    postMessage({ type: 'error', id, message: String(err) });
  }
};
```

### Main-thread rules [Design]
- Send `{type, id, ...}` messages and ignore replies with stale ids.
- Run one job at a time.
- Time out both startup and each job (tune on a slow device). On timeout or `onerror`: reject the job, `terminate()`, create a new worker, and wait for `ready`.
- A busy synchronous call can't process a "cancel" message, so `terminate()` is the reliable cancel.
- Terminating discards the worker's state, so keep the original image on the main thread. If you transferred its buffer, keep a copy or the source Blob.

### Threads
An [OpenCV forum report](https://forum.opencv.org/t/opencv-js-does-not-work-from-a-web-worker-if-wasm-threads-are-enabled/18010) describes a `--threads` build failing in a worker via `importScripts()`, with no confirmed fix. [Design] Use a single-threaded build. [Verify] Threaded builds also need cross-origin isolation headers (COOP and COEP).
