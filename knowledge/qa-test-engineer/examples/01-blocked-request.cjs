// Proves a failed engine download shows a Retry button, and Retry recovers. Run: node 01-blocked-request.cjs
const { chromium } = require('playwright');
const assert = require('node:assert');
const page_html = `<p id="s" role="status">Loading</p><button id="r" hidden>Retry</button><script>
function load() { r.hidden = true; s.textContent = 'Loading';
  const el = document.createElement('script'); el.src = '/opencv.js';
  el.onload = () => { s.textContent = 'Loaded'; };
  el.onerror = () => { el.remove(); s.textContent = 'Could not load the scanner'; r.hidden = false; };
  document.head.append(el); }
r.onclick = load; load();</script>`;
(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    // Stub server: this tests loading behavior, not OpenCV.
    await page.route('http://app.test/', (route) => route.fulfill({ contentType: 'text/html', body: page_html }));
    let block = true;
    await page.route('**/opencv.js', (route) => block ? route.abort() : route.fulfill({ contentType: 'text/javascript', body: '' }));
    await page.goto('http://app.test/');
    await page.getByRole('button', { name: 'Retry' }).waitFor();
    assert.strictEqual(await page.locator('#s').textContent(), 'Could not load the scanner');
    block = false;
    await page.getByRole('button', { name: 'Retry' }).click();
    await page.getByText('Loaded', { exact: true }).waitFor();
    console.log('PASS');
  } finally { await browser.close(); }
})().catch((e) => { console.error(e); process.exit(1); });
