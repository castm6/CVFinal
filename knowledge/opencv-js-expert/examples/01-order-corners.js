// Pure geometry, no OpenCV needed. Run: node 01-order-corners.js
const assert = require('node:assert');

function orderCorners(pts) {
  const by = (f) => [...pts].sort((a, b) => f(a) - f(b));
  const sum = by((p) => p.x + p.y);
  const diff = by((p) => p.x - p.y);
  const out = [sum[0], diff[3], sum[3], diff[0]]; // TL, TR, BR, BL
  if (new Set(out).size !== 4) throw new Error('ambiguous corners: ask for manual adjustment');
  return out;
}
function outputSize([tl, tr, br, bl]) {
  const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  return { width: Math.round(Math.max(d(tl, tr), d(bl, br))), height: Math.round(Math.max(d(tl, bl), d(tr, br))) };
}

const tl = { x: 12, y: 8 }, tr = { x: 205, y: 20 }, br = { x: 198, y: 310 }, bl = { x: 5, y: 300 };
assert.deepStrictEqual(orderCorners([br, tl, bl, tr]), [tl, tr, br, bl]);
assert.deepStrictEqual(outputSize([tl, tr, br, bl]), { width: 193, height: 292 });
assert.throws(() => orderCorners([{x:5,y:0}, {x:10,y:5}, {x:5,y:10}, {x:0,y:5}]), /ambiguous/);
console.log('PASS');
