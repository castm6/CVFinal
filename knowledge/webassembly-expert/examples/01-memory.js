// Linear memory growth detaches old views. Run: node 01-memory.js
const assert = require('node:assert');
const memory = new WebAssembly.Memory({ initial: 1, maximum: 2 });
const oldView = new Uint8Array(memory.buffer);
oldView[0] = 7;
assert.strictEqual(oldView.length, 65536);        // one 64 KiB page
assert.strictEqual(memory.grow(1), 1);            // returns the previous page count
assert.strictEqual(oldView.length, 0);            // old view is detached
const view = new Uint8Array(memory.buffer);
assert.strictEqual(view.length, 131072);
assert.strictEqual(view[0], 7);                   // contents are kept
assert.throws(() => memory.grow(1), RangeError);  // past the maximum
console.log('PASS');
