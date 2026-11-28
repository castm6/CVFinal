// Worst-case contrast of text on 82% glass over black or white. Run: node 02-contrast-check.js
const assert = require('node:assert');
const lum = (rgb) => rgb.map((v) => v / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  .reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0);
const ratio = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };
const over = (top, alpha, under) => top.map((v, i) => v * alpha + under[i] * (1 - alpha));
for (const [text, tint] of [[[17, 17, 17], [244, 244, 246]], [[255, 255, 255], [28, 28, 30]]]) {
  for (const backdrop of [[0, 0, 0], [255, 255, 255]]) {
    const r = ratio(text, over(tint, 0.82, backdrop));
    console.log(r.toFixed(2));
    assert(r >= 4.5);
  }
}
assert(ratio([255, 255, 255], over([28, 28, 30], 0.3, [255, 255, 255])) < 4.5); // thin glass fails
console.log('PASS');
