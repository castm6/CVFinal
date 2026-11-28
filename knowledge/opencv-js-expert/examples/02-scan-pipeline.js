// OpenCV.js pipeline: detect, warp, adaptive threshold, with every object deleted.
// STATUS: syntax checked only. NOT run against a real opencv.js.
// `src` is an RGBA cv.Mat owned by the caller. `order` is orderCorners from example 01.
function scan(cv, src, order) {
  const owned = [];
  const track = (o) => { owned.push(o); return o; };
  try {
    const gray = track(new cv.Mat()), blur = track(new cv.Mat()), edges = track(new cv.Mat());
    cv.cvtColor(src, gray, cv.COLOR_RGBA2GRAY);
    cv.GaussianBlur(gray, blur, new cv.Size(5, 5), 0);
    cv.Canny(blur, edges, 75, 200);
    const contours = track(new cv.MatVector()), hierarchy = track(new cv.Mat());
    cv.findContours(edges, contours, hierarchy, cv.RETR_LIST, cv.CHAIN_APPROX_SIMPLE);

    let best = null, bestArea = src.rows * src.cols * 0.2; // minimum area: tune on samples
    for (let i = 0; i < contours.size(); i++) {
      const contour = track(contours.get(i)), approx = track(new cv.Mat());
      cv.approxPolyDP(contour, approx, 0.02 * cv.arcLength(contour, true), true);
      const area = Math.abs(cv.contourArea(approx));
      if (approx.rows === 4 && area > bestArea && cv.isContourConvex(approx)) {
        const d = approx.data32S; // copy numbers out; keep no view into Wasm memory
        best = [0, 1, 2, 3].map((k) => ({ x: d[2 * k], y: d[2 * k + 1] }));
        bestArea = area;
      }
    }
    if (!best) return { found: false };

    const corners = order(best);
    const [tl, tr, br, bl] = corners;
    const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    const w = Math.round(Math.max(dist(tl, tr), dist(bl, br)));
    const h = Math.round(Math.max(dist(tl, bl), dist(tr, br)));
    const from = track(cv.matFromArray(4, 1, cv.CV_32FC2, corners.flatMap((p) => [p.x, p.y])));
    const to = track(cv.matFromArray(4, 1, cv.CV_32FC2, [0, 0, w - 1, 0, w - 1, h - 1, 0, h - 1]));
    const matrix = track(cv.getPerspectiveTransform(from, to));
    const flat = track(new cv.Mat()), flatGray = track(new cv.Mat()), bw = track(new cv.Mat());
    cv.warpPerspective(src, flat, matrix, new cv.Size(w, h), cv.INTER_LINEAR, cv.BORDER_REPLICATE, new cv.Scalar());
    cv.cvtColor(flat, flatGray, cv.COLOR_RGBA2GRAY);
    cv.adaptiveThreshold(flatGray, bw, 255, cv.ADAPTIVE_THRESH_GAUSSIAN_C, cv.THRESH_BINARY, 21, 10);
    return { found: true, corners, width: w, height: h, gray: new Uint8Array(bw.data) };
  } finally {
    owned.reverse().forEach((o) => o.delete());
  }
}
if (typeof module !== 'undefined') module.exports = { scan };
