// Turns bubble darkness (0 white .. 1 black) into answers and a score. No OpenCV needed.
(function (root) {
  const CHOICES = ['A', 'B', 'C', 'D'];
  const has = (obj, k) => Object.prototype.hasOwnProperty.call(obj, k);
  const R = {
    DEFAULT_FILL: 0.40, UNCLEAR_MIN: 0.15, FILL_MIN: 0.25, FILL_MAX: 0.70, FILL_STEP: 0.01,
    // Faint printed outlines can leak into a bubble's reading, so the "unclear" floor rises with the sheet's typical empty reading.
    unclearFloor(darkness, fill) {
      const all = darkness.flat().sort((a, b) => a - b);
      const median = all.length ? all[Math.floor(all.length / 2)] : 0;
      return Math.min(fill, Math.max(R.UNCLEAR_MIN, median + 0.12));
    },
    classifyRow(row, fill, floor = R.UNCLEAR_MIN) {
      if (row.some((v) => v >= floor && v < fill)) return { status: 'unclear', choice: null };
      const hits = row.flatMap((v, i) => (v >= fill ? [i] : []));
      if (hits.length === 0) return { status: 'blank', choice: null };
      if (hits.length > 1) return { status: 'double', choice: null };
      return { status: 'answered', choice: CHOICES[hits[0]] };
    },
    classifySheet: (darkness, fill) => { const floor = R.unclearFloor(darkness, fill); return darkness.map((row) => R.classifyRow(row, fill, floor)); },
    finalAnswers: (detected, corrections) => detected.map((d, i) => (has(corrections, i) ? corrections[i] : d.choice)),
    needsReview: (detected, corrections) => detected.flatMap((d, i) => (d.status === 'unclear' && !has(corrections, i) ? [i] : [])),
    scoreSheet: (finals, key) => ({ score: finals.filter((a, i) => a !== null && a === key[i]).length, total: key.length }),
  };
  root.ClassifyRules = Object.freeze(R);
  if (typeof module !== 'undefined') module.exports = R;
})(typeof self !== 'undefined' ? self : globalThis);
