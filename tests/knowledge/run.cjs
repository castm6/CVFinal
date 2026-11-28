// Runs every runnable knowledge example. From the repo root: node tests/knowledge/run.cjs
// Needs Node, Playwright with Chromium, Python 3 and opencv-python.
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '../..');
const files = fs.readdirSync(path.join(root, 'knowledge'), { recursive: true })
  .map((f) => path.join('knowledge', f)).filter((f) => f.includes(`${path.sep}examples${path.sep}`)).sort();

// Hand-assembled module exporting add(i32, i32) -> i32
const wasm = Buffer.from('0061736d0100000001070160027f7f017f030201000707010361646400000a09010700200020016a0b', 'hex');

(async () => {
  const server = http.createServer((req, res) => {
    if (req.url === '/add.wasm' || req.url === '/wrong.wasm') {
      res.writeHead(200, { 'content-type': req.url === '/add.wasm' ? 'application/wasm' : 'text/plain' });
      return res.end(wasm);
    }
    const file = files.find((f) => req.url === '/' + f.split(path.sep).join('/'));
    if (!file) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': 'text/html' });
    res.end(fs.readFileSync(path.join(root, file)));
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const browser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
  let failed = 0;
  const report = (status, file, detail = '') => { console.log(status.padEnd(12), file, detail); if (status === 'FAIL') failed++; };

  for (const file of files) {
    const full = path.join(root, file);
    try {
      if (file.endsWith('.html')) {
        const page = await browser.newPage();
        await page.goto(`http://127.0.0.1:${server.address().port}/${file.split(path.sep).join('/')}`);
        await page.waitForFunction(() => window.result, null, { timeout: 10000 });
        const result = await page.evaluate(() => window.result);
        await page.close();
        report(result === 'PASS' ? 'PASS' : 'FAIL', file, result === 'PASS' ? '' : result);
      } else if (file.endsWith('02-grade-pipeline.js')) {
        execFileSync('node', ['--check', full]);
        report('SYNTAX-ONLY', file, '(no opencv.js available)');
      } else if (/\.(c?js|py)$/.test(file)) {
        const out = execFileSync(file.endsWith('.py') ? 'python3' : 'node', [full], { cwd: root, encoding: 'utf8', timeout: 60000 });
        report('PASS', file, out.trim().split('\n').pop().replace(/^PASS ?/, ''));
      } else if (file.endsWith('.toml')) {
        execFileSync('python3', ['-c', 'import sys,tomllib; tomllib.load(open(sys.argv[1],"rb"))', full]);
        report('PARSE-ONLY', file);
      } else if (file.endsWith('.json')) {
        JSON.parse(fs.readFileSync(full, 'utf8'));
        report('PARSE-ONLY', file);
      } else report('NOT-CODE', file);
    } catch (e) { report('FAIL', file, e.message.slice(0, 600)); }
  }
  await browser.close();
  server.close();
  process.exitCode = failed ? 1 : 0;
})();
