// OpenCV.js vision pipeline (runs in the Web Worker): find 4 markers, flatten, check orientation,
// score every bubble. Every OpenCV object is created through track() and deleted in finally.
(function (root) {
  function analyze(cv, imageData, options = {}) {
    const L = root.SheetLayout;
    const owned = [];
    let live = 0;
    const track = (o) => { owned.push(o); live++; return o; };
    const release = () => { while (owned.length) { owned.pop().delete(); live--; } };
    const mem = () => ({ liveHandles: live, heapBytes: cv.HEAPU8 ? cv.HEAPU8.buffer.byteLength : 0 });
    let result;
    try {
      const src = track(cv.matFromImageData(imageData));
      const gray = track(new cv.Mat());
      cv.cvtColor(src, gray, cv.COLOR_RGBA2GRAY);
      let corners = options.corners || null;
      const source = corners ? 'manual' : 'auto';
      if (!corners) {
        const search = findMarkers(cv, gray, track);
        if (!search.corners) result = { ok: false, reason: 'markers_not_found', found: search.found };
        else corners = search.corners;
      }
      if (!result) result = read(cv, L, gray, corners, source, track);
    } finally {
      release(); // runs on success, rejection, and throws
    }
    result.mem = mem();
    return result;
  }

  // Order four points clockwise (as seen on screen), starting nearest the image's top left.
  function orderClockwise(points) {
    const cx = points.reduce((s, p) => s + p.x, 0) / 4, cy = points.reduce((s, p) => s + p.y, 0) / 4;
    const sorted = [...points].sort((a, b) => Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx));
    let first = 0;
    sorted.forEach((p, i) => { if (p.x + p.y < sorted[first].x + sorted[first].y) first = i; });
    return sorted.slice(first).concat(sorted.slice(0, first));
  }

  // True when the four points make a convex shape that is large enough to flatten.
  function isUsableQuad(q, imageArea) {
    let sign = 0, area = 0;
    for (let i = 0; i < 4; i++) {
      const a = q[i], b = q[(i + 1) % 4], c = q[(i + 2) % 4];
      const cross = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x);
      if (Math.abs(cross) < 1) return false;
      if (sign && Math.sign(cross) !== sign) return false;
      sign = Math.sign(cross);
      area += a.x * b.y - b.x * a.y;
    }
    return Math.abs(area) / 2 > imageArea * 0.05;
  }

  function findMarkers(cv, gray, track) {
    const binary = track(new cv.Mat());
    // The block must be much bigger than a marker, or the marker turns hollow.
    const block = Math.max(101, Math.round(Math.max(gray.rows, gray.cols) / 8) | 1);
    cv.adaptiveThreshold(gray, binary, 255, cv.ADAPTIVE_THRESH_GAUSSIAN_C, cv.THRESH_BINARY_INV, block, 15);
    const contours = track(new cv.MatVector()), hierarchy = track(new cv.Mat());
    cv.findContours(binary, contours, hierarchy, cv.RETR_LIST, cv.CHAIN_APPROX_SIMPLE);
    const imageArea = gray.rows * gray.cols;
    const candidates = [];
    const count = contours.size();
    for (let i = 0; i < count; i++) {
      const contour = contours.get(i);
      let approx = null;
      try {
        if (Math.abs(cv.contourArea(contour)) < imageArea * 0.0002) continue;
        approx = new cv.Mat();
        cv.approxPolyDP(contour, approx, 0.04 * cv.arcLength(contour, true), true);
        const area = Math.abs(cv.contourArea(approx));
        if (approx.rows !== 4 || area > imageArea * 0.03 || !cv.isContourConvex(approx)) continue;
        const d = approx.data32S;
        const pts = [0, 1, 2, 3].map((k) => ({ x: d[2 * k], y: d[2 * k + 1] }));
        const sides = pts.map((p, k) => Math.hypot(p.x - pts[(k + 1) % 4].x, p.y - pts[(k + 1) % 4].y));
        if (Math.min(...sides) / Math.max(...sides) < 0.6) continue; // markers are square-ish
        const x = pts.reduce((s, p) => s + p.x, 0) / 4, y = pts.reduce((s, p) => s + p.y, 0) / 4;
        const half = Math.max(1, Math.round(Math.min(...sides) / 4));
        const centre = binary.roi(new cv.Rect(Math.round(x) - half, Math.round(y) - half, 2 * half, 2 * half));
        const solid = cv.mean(centre)[0] > 230;
        centre.delete();
        const squareness = area / (sides.reduce((s, v) => s + v, 0) / 4) ** 2;
        if (solid && squareness > 0.75) candidates.push({ x, y, area });
      } finally {
        if (approx) approx.delete();
        contour.delete();
      }
    }
    // The same square can appear twice (inner and outer edge): keep the larger one.
    candidates.sort((a, b) => b.area - a.area);
    const unique = candidates.filter((c, i) => !candidates.slice(0, i).some((o) => Math.hypot(o.x - c.x, o.y - c.y) < Math.sqrt(o.area) / 2));
    const found = unique.map(({ x, y }) => ({ x, y }));
    if (unique.length < 4) return { found, corners: null };
    const top = unique.slice(0, 4);
    // If in doubt, give up: uneven sizes, or a fifth square about as big as the fourth.
    if (top[0].area > top[3].area * 6) return { found, corners: null };
    if (unique[4] && unique[4].area > top[3].area * 0.6) return { found, corners: null };
    const corners = orderClockwise(top.map(({ x, y }) => ({ x, y })));
    return { found, corners: isUsableQuad(corners, imageArea) ? corners : null };
  }

  const clamp01 = (v) => Math.min(1, Math.max(0, v));

  function read(cv, L, gray, rawCorners, source, track) {
    const reject = (reason) => ({ ok: false, reason, found: rawCorners });
    const corners = orderClockwise(rawCorners);
    if (!isUsableQuad(corners, gray.rows * gray.cols)) return reject('markers_mismatch');

    const flat = track(new cv.Mat());
    const size = new cv.Size(L.width, L.height);
    const points = (list) => track(cv.matFromArray(4, 1, cv.CV_32FC2, list.flatMap((p) => [p.x, p.y])));
    const to = points(L.markers);
    const meanOf = (mat, x, y, w, h) => {
      const roi = mat.roi(new cv.Rect(x, y, w, h));
      try { return cv.mean(roi)[0]; } finally { roi.delete(); }
    };
    // Darkness of a patch compared with a patch of blank paper.
    const patch = (x, y, w, h, px, py) => clamp01(1 - meanOf(flat, x, y, w, h) / Math.max(meanOf(flat, px - 10, py - 10, 20, 20), 1));

    const matches = [];
    let markersSeen = false;
    for (let k = 0; k < 4; k++) { // try the four rotations
      const turned = [0, 1, 2, 3].map((i) => corners[(i + k) % 4]);
      const matrix = track(cv.getPerspectiveTransform(points(turned), to));
      cv.warpPerspective(gray, flat, matrix, size, cv.INTER_LINEAR, cv.BORDER_CONSTANT, new cv.Scalar(255));
      const markersOk = L.markers.every((m) => {
        const px = m.x + (m.x < L.width / 2 ? 45 : -45), py = m.y + (m.y < L.height / 2 ? 45 : -45);
        return patch(m.x - 8, m.y - 8, 16, 16, px, py) > 0.3;
      });
      if (!markersOk) continue;
      markersSeen = true;
      const b = L.orientationBar;
      if (patch(b.x + 15, b.y + 7, b.width - 30, b.height - 14, 300, 100) > 0.3) matches.push({ k, turned });
    }
    if (!markersSeen) return reject('markers_mismatch');
    if (matches.length !== 1) return reject('orientation_failed');

    const { k, turned } = matches[0];
    const matrix = track(cv.getPerspectiveTransform(points(turned), to));
    cv.warpPerspective(gray, flat, matrix, size, cv.INTER_LINEAR, cv.BORDER_CONSTANT, new cv.Scalar(255));

    // Estimate the paper brightness everywhere, so shadows do not count as ink.
    const paper = track(new cv.Mat());
    const kernel = track(cv.getStructuringElement(cv.MORPH_RECT, new cv.Size(41, 41)));
    cv.dilate(flat, paper, kernel);
    cv.blur(paper, paper, new cv.Size(41, 41));

    const r = L.sampleRadius, side = 2 * r + 1;
    const mask = track(cv.Mat.zeros(side, side, cv.CV_8UC1));
    cv.circle(mask, new cv.Point(r, r), r, new cv.Scalar(255), -1);
    const masked = (mat, x, y) => {
      const roi = mat.roi(new cv.Rect(x - r, y - r, side, side));
      try { return cv.mean(roi, mask)[0]; } finally { roi.delete(); }
    };
    const darkness = Array.from({ length: L.questions }, (_, q) => L.choices.map((_, c) => {
      const { x, y } = L.bubble(q, c);
      return clamp01(1 - masked(flat, x, y) / Math.max(masked(paper, x, y), 1));
    }));

    const rgba = track(new cv.Mat());
    cv.cvtColor(flat, rgba, cv.COLOR_GRAY2RGBA);
    const buffer = new Uint8Array(rgba.data).slice().buffer; // copy out of Wasm memory
    // Clockwise rotation of the sheet as it appears in the photo.
    return { ok: true, darkness, sheet: { width: L.width, height: L.height, buffer }, corners: turned, cornersSource: source, rotation: k * 90 };
  }

  root.BubblePipeline = { analyze };
})(typeof self !== 'undefined' ? self : globalThis);
