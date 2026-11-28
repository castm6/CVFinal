// Verifies deployed headers. Real use: node 02-check-headers.cjs https://SITE.netlify.app
// With no argument it tests itself against a local stand-in server (not Netlify).
const assert = require('node:assert');
const http = require('node:http');

async function checkSite(base) {
  const problems = [];
  const js = await fetch(new URL('/vendor/opencv-4.13.0/opencv.js', base), { method: 'HEAD' });
  if (!js.ok) problems.push(`opencv.js status ${js.status}`);
  if (!/javascript/.test(js.headers.get('content-type') ?? '')) problems.push('opencv.js is not a JavaScript type');
  if (!/immutable/.test(js.headers.get('cache-control') ?? '')) problems.push('opencv.js lacks immutable caching');
  const missing = await fetch(new URL('/vendor/does-not-exist.js', base), { method: 'HEAD' });
  if (missing.status !== 404) problems.push(`missing file returned ${missing.status}`);
  return problems;
}

async function selfTest() {
  let good = true;
  const server = http.createServer((req, res) => {
    const found = req.url.endsWith('/opencv.js') || !good;
    res.writeHead(found ? 200 : 404, good && found
      ? { 'content-type': 'application/javascript', 'cache-control': 'public, max-age=31536000, immutable' }
      : { 'content-type': 'text/html' });
    res.end();
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    assert.deepStrictEqual(await checkSite(base), []);
    good = false;
    assert.strictEqual((await checkSite(base)).length, 3);
    console.log('PASS (local stand-in)');
  } finally { server.close(); }
}

const target = process.argv[2];
(target ? checkSite(target).then((p) => { console.log(p.length ? p.join('\n') : 'PASS'); process.exitCode = p.length ? 1 : 0; }) : selfTest())
  .catch((e) => { console.error(e.message); process.exit(1); });
