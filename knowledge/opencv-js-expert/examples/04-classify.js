// Turns bubble darkness into answers and a score. No OpenCV needed. Run: node 04-classify.js
const assert = require('node:assert');

function classify(row, filled = 0.4, faint = 0.15) {
  if (row.some((v) => v >= faint && v < filled)) return { status: 'unclear' };
  const hits = row.flatMap((v, i) => (v >= filled ? [i] : []));
  if (hits.length === 0) return { status: 'blank' };
  if (hits.length > 1) return { status: 'double' };
  return { status: 'answered', choice: 'ABCD'[hits[0]] };
}
function grade(answers, key) {
  return {
    score: answers.filter((a, i) => a.status === 'answered' && a.choice === key[i]).length,
    total: key.length,
    needsReview: answers.flatMap((a, i) => (a.status === 'unclear' ? [i + 1] : [])),
  };
}

const rows = [[0.8, 0, 0, 0], [0, 0, 0, 0], [0.8, 0, 0.7, 0], [0.8, 0.3, 0, 0], [0, 0.4, 0, 0], [0, 0, 0.15, 0]];
const got = rows.map((r) => classify(r));
assert.deepStrictEqual(got.map((a) => a.status), ['answered', 'blank', 'double', 'unclear', 'answered', 'unclear']);
assert.deepStrictEqual(grade(got, ['A', 'A', 'A', 'A', 'C', 'C']), { score: 1, total: 6, needsReview: [4, 6] });
assert.strictEqual(classify([0, 0.4, 0, 0], 0.5).status, 'unclear'); // the slider changes the result
console.log('PASS');
