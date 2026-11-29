// Classic Web Worker: loads opencv.js once, then grades one photo per message.
let cvApi = null;
const started = performance.now();
const fail = (err) => postMessage({ type: 'init_error', id: 0, message: String((err && err.message) || err) });

onmessage = ({ data }) => {
  const { type, id } = data;
  if (type === 'debug_hang') for (;;) {} // used by the recovery test only
  if (type !== 'grade') return postMessage({ type: 'error', id, code: 'bad_request', message: 'unknown message' });
  if (!cvApi) return postMessage({ type: 'error', id, code: 'not_ready', message: 'OpenCV is still loading' });
  const { width, height, buffer, corners } = data;
  if (!(width > 0 && height > 0 && buffer && buffer.byteLength === width * height * 4)) {
    return postMessage({ type: 'error', id, code: 'bad_request', message: 'bad image data' });
  }
  try {
    const t = performance.now();
    const result = self.BubblePipeline.analyze(cvApi, new ImageData(new Uint8ClampedArray(buffer), width, height), { corners });
    postMessage({ type: 'done', id, result, processMs: performance.now() - t }, result.sheet ? [result.sheet.buffer] : []);
  } catch (err) {
    postMessage({ type: 'error', id, code: 'pipeline_error', message: String((err && err.message) || err) });
  }
};

try {
  importScripts('vision/layout.js', 'vision/pipeline.js');
  importScripts('vendor/opencv-4.13.0/opencv.js');
  // In this build `cv` has a then() method. It must be removed before resolving, or it can loop forever.
  self.cv.then((m) => {
    delete m.then;
    cvApi = m;
    postMessage({ type: 'ready', id: 0, loadMs: performance.now() - started });
  });
} catch (err) {
  fail(err);
}
