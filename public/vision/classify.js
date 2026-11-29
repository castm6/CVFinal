// Turns bubble darkness (0 white .. 1 black) into answers and a score. No OpenCV needed.
(function (root) {
  const CHOICES = ['A', 'B', 'C', 'D'];
  const has = (obj, k) => Object.prototype.hasOwnProperty.call(obj, k);
  const R = {
    DEFAULT_FILL: 0.40, UNCLEAR_MIN: 0.15, FILL_MIN: 0.25, FILL_MAX: 0.70, FILL_STEP: 0.01,
    classifyRow(row, fill) {
      if (row.some((v) => v >= R.UNCLEAR_MIN && v < fill)) return { status: 'unclear', choice: null };
      const hits = row.flatMap((v, i) => (v >= fill ? [i] : []));
      if (hits.length === 0) return { status: 'blank', choice: null };
      if (hits.length > 1) return { status: 'double', choice: null };
      return { status: 'answered', choice: CHOICES[hits[0]] };
    },
    classifySheet: (darkness, fill) => darkness.map((row) => R.classifyRow(row, fill)),
    finalAnswers: (detected, corrections) => detected.map((d, i) => (has(corrections, i) ? corrections[i] : d.choice)),
    needsReview: (detected, corrections) => detected.flatMap((d, i) => (d.status === 'unclear' && !has(corrections, i) ? [i] : [])),
    scoreSheet: (finals, key) => ({ score: finals.filter((a, i) => a !== null && a === key[i]).length, total: key.length }),
  };
  root.ClassifyRules = Object.freeze(R);
  if (typeof module !== 'undefined') module.exports = R;
})(typeof self !== 'undefined' ? self : globalThis);
