// Regression: readings from a real phone photo. Run: node tests/real-photo.test.cjs
const assert = require('node:assert');
const Rules = require('../public/vision/classify.js');
const { darkness, expected } = require('./real-photo-darkness.json');
const got = Rules.classifySheet(darkness, Rules.DEFAULT_FILL).map((d) => d.choice || d.status);
assert.deepStrictEqual(got, expected);
console.log('PASS real photo readings: 20/20 answered, none unclear');
