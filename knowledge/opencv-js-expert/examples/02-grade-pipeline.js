// OpenCV.js grading pipeline: find markers, flatten, score bubbles, delete every object.
// STATUS: syntax checked only. NOT run against a real opencv.js. Mirrors 03-pipeline-check.py.
// Orientation (rotation) checking is not included yet.
// `src` is an RGBA cv.Mat owned by the caller. `order` is orderCorners from example 01.
// `layout` is { width, height, markers: [{x,y} x4 TL TR BR BL], bubbles: [[{x,y} per choice] per question] }.
function darkness(cv, src, order, layout) {
  const owned = [];
  const track = (o) => { owned.push(o); return o; };
  try {
    const gray = track(new cv.Mat()), bin = track(new cv.Mat());
    cv.cvtColor(src, gray, cv.COLOR_RGBA2GRAY);
    cv.adaptiveThreshold(gray, bin, 255, cv.ADAPTIVE_THRESH_GAUSSIAN_C, cv.THRESH_BINARY_INV, 101, 15);
    const contours = track(new cv.MatVector()), hierarchy = track(new cv.Mat());
    cv.findContours(bin, contours, hierarchy, cv.RETR_LIST, cv.CHAIN_APPROX_SIMPLE);

    const centres = [];
    for (let i = 0; i < contours.size(); i++) {
      const contour = track(contours.get(i)), approx = track(new cv.Mat());
      cv.approxPolyDP(contour, approx, 0.03 * cv.arcLength(contour, true), true);
      const area = Math.abs(cv.contourArea(approx));
      if (approx.rows !== 4 || area < 600 || !cv.isContourConvex(approx)) continue;
      const r = cv.boundingRect(approx);
      const inner = track(bin.roi(new cv.Rect(r.x + (r.width >> 2), r.y + (r.height >> 2), r.width >> 1, r.height >> 1)));
      const ratio = r.width / r.height;
      if (cv.mean(inner)[0] <= 230 || ratio <= 0.7 || ratio >= 1.4 || area / (r.width * r.height) <= 0.7) continue;
      const d = approx.data32S; // copy numbers out; keep no view into Wasm memory
      centres.push({ x: (d[0] + d[2] + d[4] + d[6]) / 4, y: (d[1] + d[3] + d[5] + d[7]) / 4 });
    }
    if (centres.length < 4) return { found: false };

    const flatten = (p) => p.flatMap((c) => [c.x, c.y]);
    const from = track(cv.matFromArray(4, 1, cv.CV_32FC2, flatten(order(centres))));
    const to = track(cv.matFromArray(4, 1, cv.CV_32FC2, flatten(layout.markers)));
    const matrix = track(cv.getPerspectiveTransform(from, to));
    const flat = track(new cv.Mat()), paper = track(new cv.Mat());
    const size = new cv.Size(layout.width, layout.height);
    cv.warpPerspective(gray, flat, matrix, size, cv.INTER_LINEAR, cv.BORDER_CONSTANT, new cv.Scalar(255));
    const kernel = track(cv.getStructuringElement(cv.MORPH_RECT, new cv.Size(41, 41)));
    cv.dilate(flat, paper, kernel);
    cv.blur(paper, paper, new cv.Size(41, 41));

    const R = 9;
    const mask = track(cv.Mat.zeros(2 * R + 1, 2 * R + 1, cv.CV_8UC1));
    cv.circle(mask, new cv.Point(R, R), R, new cv.Scalar(255), -1);
    const scores = layout.bubbles.map((row) => row.map(({ x, y }) => {
      const rect = new cv.Rect(x - R, y - R, 2 * R + 1, 2 * R + 1);
      const ink = track(flat.roi(rect)), bg = track(paper.roi(rect));
      const level = cv.mean(bg, mask)[0]; // paper is nearly constant across one bubble
      return Math.min(1, Math.max(0, 1 - cv.mean(ink, mask)[0] / Math.max(level, 1)));
    }));
    return { found: true, scores };
  } finally {
    owned.reverse().forEach((o) => o.delete());
  }
}
if (typeof module !== 'undefined') module.exports = { darkness };
