// End-to-end test of the real app with the real opencv.js in headless Chromium. Run: node tests/app.test.cjs
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const assert = require('node:assert');
const { chromium } = require('playwright');
const serve = require('./serve.cjs');
const expected = JSON.parse(fs.readFileSync(path.join(__dirname, 'samples/expected.json')));
const shots = process.env.SHOTS || path.join(require('node:os').tmpdir(), 'bubble-shots');
fs.mkdirSync(shots, { recursive: true });
const sample = (n) => path.join(__dirname, 'samples', `${n}.jpg`);
let failed = 0;
async function step(name, fn) {
  try { const note = await fn(); console.log('PASS', name, note || ''); }
  catch (e) { failed++; console.log('FAIL', name, e.message.split('\n').slice(0, 4).join(' | ')); }
}

(async () => {
  let site = await serve();
  const browser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
  const context = await browser.newContext({ acceptDownloads: true, permissions: ['camera'] });
  const page = await context.newPage();
  const problems = [], offsite = [];
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
  context.on('request', (r) => { if (/^https?:/.test(r.url()) && !r.url().startsWith(site.url)) offsite.push(r.url()); });
  const text = (s) => page.locator(s).textContent();
  const waitText = (s, re) => page.waitForFunction(([sel, src]) => new RegExp(src).test(document.querySelector(sel).textContent), [s, re.source], { timeout: 30000 });
  const grade = async (name) => {
    await page.goto(site.url + '/index.html?test=1#grade');
    await waitText('#engine', /Grader ready/);
    await page.setInputFiles('#fileInput', sample(name));
    await page.waitForFunction(() => !document.querySelector('#gradeButton').disabled);
    await page.click('#gradeButton');
  };
  const answers = ['A', 'B', 'C', 'D'];

  await step('loads; Grade disabled without a key', async () => {
    await page.goto(site.url + '/index.html?test=1');
    await waitText('#engine', /Grader ready/);
    await page.setInputFiles('#fileInput', sample('01-clean-dark'));
    assert(await page.isDisabled('#gradeButton'));
  });
  await step('create answer key, incomplete key refused', async () => {
    await page.click('nav a[href="#keys"]');
    await page.click('#newKey');
    await page.fill('#keyName', 'Quiz <b>1</b>');
    await page.click('#keyForm button[type=submit]');
    await waitText('#keyMessage', /question 1, 2/);
    // Key matches sample 02's pattern, except question 1 is deliberately different.
    for (let q = 0; q < 20; q++) await page.check(`input[name=q${q}][value=${q === 0 ? 'A' : answers[(q + 1) % 4]}]`);
    await page.click('#keyForm button[type=submit]');
    await waitText('#keyList', /Quiz <b>1<\/b>/);
    assert.strictEqual(await page.locator('#keyList b').count(), 0, 'name was treated as HTML');
  });
  await step('grade, review required, correct, save', async () => {
    await grade('02-blank-double-unclear');
    await page.waitForSelector('#review:not([hidden])');
    assert(await page.isDisabled('#saveButton'), 'save should be blocked');
    await waitText('#reviewStatus', /Check 1 unclear/);
    // Expected: q1 wrong; q4 blank, q8 double, q12 unclear score zero: 16 of 20.
    assert.strictEqual(await text('#score'), '16 / 20 so far');
    await page.screenshot({ path: `${shots}/review-light.png`, fullPage: true });
    await page.selectOption('select[data-question="11"]', answers[(11 + 1) % 4]);
    assert.strictEqual(await text('#score'), '17 / 20');
    await page.click('#saveButton');
    await waitText('#saveMessage', /Enter a student/);
    await page.fill('#studentName', '=Test Student');
    await page.click('#saveButton');
    await waitText('#saveMessage', /Saved =Test Student: 17 \/ 20/);
    return (await text('#timing')).split('.')[0];
  });
  await step('threshold slider re-grades without the worker and keeps corrections', async () => {
    await page.evaluate(() => { window.__calls = 0; const g = window.__test.client.grade; window.__test.client.grade = (...a) => { window.__calls++; return g(...a); }; });
    const set = (v) => page.$eval('#threshold', (s, val) => { s.value = val; s.dispatchEvent(new Event('input')); }, v);
    await set('0.25');
    const low = await text('#score');
    await set('0.70');
    const high = await text('#score');
    await set('0.40');
    assert.strictEqual(await page.evaluate(() => window.__calls), 0);
    assert.strictEqual(await text('#score'), '17 / 20');
    return `at 25%: ${low}; at 70%: ${high}`;
  });
  await step('result survives reload; sheet viewable', async () => {
    await page.reload();
    await page.goto(site.url + '/index.html?test=1#results');
    await waitText('#resultList', /=Test Student: 17 \/ 20/);
    await waitText('#resultList', /changed by hand: 12/);
    await page.click('#resultList button:has-text("View sheet")');
    await page.waitForFunction(() => document.querySelector('#resultList img')?.naturalWidth === 850);
  });
  await step('export CSV and JSON', async () => {
    const get = async (id) => { const [d] = await Promise.all([page.waitForEvent('download'), page.click(id)]); return fs.readFileSync(await d.path(), 'utf8'); };
    const csv = await get('#exportCsv'), json = JSON.parse(await get('#exportJson'));
    assert(csv.includes("'=Test Student"), 'formula not escaped');
    assert.strictEqual(csv.trim().split('\r\n').length, 2);
    assert.strictEqual(json.results.length, 1);
    assert(!('original' in json.results[0]));
    const blobs = await page.evaluate(async () => { const m = await import('./db.js'); const d = await m.openDatabase(); const r = (await d.listResults())[0]; d.close(); return [r.original.type, r.sheet.type, r.original.size > 1000]; });
    assert.deepStrictEqual(blobs, ['image/jpeg', 'image/png', true]);
  });
  await step('rejected photos show no grade', async () => {
    for (const [name, re] of [['09-missing-marker', /all four black squares/], ['10-no-orientation-bar', /which way up/], ['12-junk-noise', /all four black squares/]]) {
      await grade(name);
      await waitText('#gradeMessage', re);
      assert(await page.isHidden('#review'), name);
    }
  });
  await step('rotated sheet grades the same', async () => {
    await grade('04-rotated-180');
    await page.waitForSelector('#review:not([hidden])');
    const rows = await page.locator('#answers li').allTextContents();
    expected['04-rotated-180'].expected.forEach((a, i) => assert(rows[i].includes(`Detected ${a}`), `q${i + 1}`));
  });
  await step('manual markers by keyboard and tap', async () => {
    await grade('01-clean-dark');
    await page.waitForSelector('#review:not([hidden])');
    const auto = await text('#score');
    const points = await page.evaluate(async () => {
      const c = document.querySelector('#photo');
      return (await window.__test.client.grade(c.getContext('2d').getImageData(0, 0, c.width, c.height))).corners;
    });
    await page.click('#manualButton');
    await page.click('#gradeButton');
    // With snapping, handles near the squares are pulled onto them, so either outcome is fine here; far-off handles are covered in vision.test.cjs.
    await page.waitForFunction(() => !document.querySelector('#review').hidden || /not on the four black squares/.test(document.querySelector('#gradeMessage').textContent));
    // Order handles as the editor does: TL TR BR BL.
    for (let i = 0; i < 4; i++) {
      const handle = page.locator('.handle').nth(i);
      await handle.focus();
      await page.keyboard.press('Enter'); // select
      await page.locator('#photo').scrollIntoViewIfNeeded();
      const box = await page.locator('#photo').boundingBox();
      const size = await page.$eval('#photo', (c) => [c.width, c.height]);
      // Tap near the square (non-drag), dispatched on the photo even if another handle overlaps.
      await page.$eval('#photo', (c, p) => c.dispatchEvent(new MouseEvent('click', { clientX: p.x, clientY: p.y, bubbles: true })),
        { x: box.x + (points[i].x / size[0]) * box.width, y: box.y + (points[i].y / size[1]) * box.height });
      const before = await handle.getAttribute('aria-label');
      await handle.focus();
      await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowLeft');
      assert.strictEqual(await handle.getAttribute('aria-label'), before);
    }
    await page.click('#gradeButton');
    await page.waitForSelector('#review:not([hidden])');
    assert((await text('#timing')).includes('placed by hand'));
    assert.strictEqual(await text('#score'), auto);
  });
  await step('stuck worker is stopped and replaced', async () => {
    const code = await page.evaluate(() => window.__test.client.debugHang(1500).then(() => 'resolved', (e) => e.code));
    assert.strictEqual(code, 'job_timeout');
    await waitText('#engine', /Grader ready/);
    await page.click('#gradeButton');
    await page.waitForSelector('#review:not([hidden])');
  });
  await step('webcam (fake device): capture and release', async () => {
    await page.click('#cameraButton');
    await page.waitForFunction(() => !document.querySelector('#snap').disabled);
    await page.evaluate(() => { window.__track = document.querySelector('#video').srcObject.getTracks()[0]; });
    await page.click('#snap');
    assert.strictEqual(await page.evaluate(() => window.__track.readyState), 'ended');
    await page.click('#gradeButton');
    await waitText('#gradeMessage', /black squares/);
  });
  await step('webcam: take several photos, they join the batch, Done releases the camera', async () => {
    await page.goto(site.url + '/index.html?test=1#grade');
    await waitText('#engine', /Grader ready/);
    await page.click('#cameraManyButton');
    await page.waitForFunction(() => !document.querySelector('#snap').disabled);
    await page.evaluate(() => { window.__track = document.querySelector('#video').srcObject.getTracks()[0]; });
    for (let i = 1; i <= 3; i++) { await page.click('#snap'); await waitText('#cameraCount', new RegExp(`${i} photo`)); }
    assert.strictEqual(await page.evaluate(() => window.__track.readyState), 'live', 'camera should stay open between photos');
    await page.waitForFunction(() => document.querySelectorAll('#batchList > li').length === 3);
    assert.match(await page.locator('#batchList > li input').first().inputValue(), /Camera photo 1/);
    await page.click('#cameraDone');
    assert.strictEqual(await page.evaluate(() => window.__track.readyState), 'ended');
    assert(await page.isHidden('#camera'));
  });
  await step('printable sheet, filled and distorted, grades correctly (layout drift check)', async () => {
    const sheet = await context.newPage();
    await sheet.setViewportSize({ width: 900, height: 1300 });
    await sheet.goto(site.url + '/sheet.html');
    await sheet.addStyleTag({ content: '#sheet{width:850px;max-width:none}' });
    await sheet.evaluate(() => {
      for (let q = 0; q < 20; q++) { const { x, y } = SheetLayout.bubble(q, (q + 1) % 4); const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); for (const [k, v] of Object.entries({ cx: x, cy: y, r: 12, fill: '#222' })) c.setAttribute(k, v); document.querySelector('#sheet').append(c); }
    });
    const png = path.join(shots, 'printed.png');
    await sheet.locator('#sheet').screenshot({ path: png });
    await sheet.screenshot({ path: `${shots}/sheet.png`, fullPage: true });
    const pdf = await sheet.pdf({ preferCSSPageSize: true, printBackground: true });
    const pages = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
    await sheet.close();
    const photo = path.join(shots, 'printed-photo.jpg');
    execFileSync('python3', ['-c', 'import sys,cv2; sys.path.insert(0,"tests"); import make_samples as m; s=cv2.resize(cv2.imread(sys.argv[1],0),(850,1100)); cv2.imwrite(sys.argv[2],m.photo(s,m.UPRIGHT,m.SIZE))', png, photo]);
    await page.goto(site.url + '/index.html?test=1');
    await waitText('#engine', /Grader ready/);
    await page.setInputFiles('#fileInput', photo);
    await page.click('#gradeButton');
    await page.waitForSelector('#review:not([hidden])');
    const rows = await page.locator('#answers li').allTextContents();
    const right = rows.filter((r, i) => r.includes(`Detected ${answers[(i + 1) % 4]}.`)).length;
    assert.strictEqual(right, 20, `${right}/20`);
    assert.strictEqual(pages, 1, `printed pages: ${pages}`);
    return '20/20, prints on 1 page';
  });
  await step('dark mode, phone width: no sideways scroll', async () => {
    await page.setViewportSize({ width: 375, height: 760 });
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.screenshot({ path: `${shots}/phone-dark.png`, fullPage: true });
    for (const url of ['/index.html#grade', '/index.html#keys', '/index.html#results', '/sheet.html', '/how-it-works.html', '/resources.html']) {
      await page.goto(site.url + url);
      const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      assert(over <= 0, `${url} overflows by ${over}px`);
    }
    await page.setViewportSize({ width: 1100, height: 850 });
    await page.emulateMedia({ colorScheme: 'light' });
  });
  await step('keyboard only: choose key and grade', async () => {
    await page.goto(site.url + '/index.html?test=1#grade');
    await waitText('#engine', /Grader ready/);
    const tabTo = async (id) => { for (let i = 0; i < 60; i++) { if (await page.evaluate(() => document.activeElement.id) === id) return; await page.keyboard.press('Tab'); } throw new Error('cannot reach ' + id); };
    await tabTo('fileButton');
    const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.keyboard.press('Enter')]);
    await chooser.setFiles(sample('01-clean-dark'));
    await page.waitForFunction(() => !document.querySelector('#gradeButton').disabled);
    await tabTo('gradeButton');
    await page.keyboard.press('Enter');
    await page.waitForSelector('#review:not([hidden])');
    await tabTo('studentName');
    await page.keyboard.type('Keyboard User');
    await tabTo('saveButton');
    await page.keyboard.press('Enter');
    await waitText('#saveMessage', /Saved Keyboard User/);
  });
  await step('offline: reload, grade, and results still there', async () => {
    await page.goto(site.url + '/index.html?test=1');
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await page.waitForFunction(() => navigator.serviceWorker.controller);
    const port = Number(new URL(site.url).port);
    site.close(); // stop the server as well as going offline
    await context.setOffline(true);
    try {
      await grade('01-clean-dark');
      await page.waitForSelector('#review:not([hidden])');
      for (const url of ['/sheet.html', '/how-it-works.html', '/resources.html']) { await page.goto(site.url + url); assert((await page.title()).length > 0); }
      await page.goto(site.url + '/index.html#results');
      await waitText('#resultList', /Keyboard User/);
    } finally { await context.setOffline(false); site = await serve(port); }
  });
  await step('batch: pick several photos, grade all, save the ready ones, review a flagged one', async () => {
    await page.goto(site.url + '/index.html?test=1#grade');
    await waitText('#engine', /Grader ready/);
    await page.setInputFiles('#fileInput', ['01-clean-dark', '06-tilted-20deg', '02-blank-double-unclear', '13-blank-page'].map(sample));
    await page.waitForSelector('#batch:not([hidden])');
    assert.strictEqual(await page.locator('#batchList > li').count(), 4);
    assert(await page.isHidden('#photoArea'), 'several photos should not open the single-photo editor');
    assert.match(await text('#batchGrade'), /Grade 4 sheets/);
    await page.click('#batchGrade');
    await waitText('#batchSummary', /2 ready to save, 1 need a look, 1 could not be read/);
    const rows = await page.$$eval('#batchList > li', (li) => li.map((n) => n.querySelector('.state').textContent));
    assert(/^\d+ \/ 20$/.test(rows[0]) && /^\d+ \/ 20$/.test(rows[1]), rows.join(' | '));
    assert(/Needs a look: 1 unclear/.test(rows[2]) && /four black squares/.test(rows[3]), rows.join(' | '));
    await page.click('#batchSave');
    await waitText('#batchMessage', /Saved 2 sheets\. 1 sheet still need a look/);
    await waitText('#batchSummary', /2 saved/);
    // Review the flagged sheet in the normal review screen: the name is prefilled from the file name.
    await page.click('#batchList > li:nth-child(3) button:has-text("Review")');
    await page.waitForSelector('#review:not([hidden])');
    assert.strictEqual(await page.inputValue('#studentName'), '02-blank-double-unclear');
    await page.selectOption('select[data-question="11"]', 'A');
    await page.click('#saveButton');
    await waitText('#saveMessage', /Saved 02-blank-double-unclear/);
    await waitText('#batchSummary', /3 saved/);
    // A single extra photo goes into the batch too.
    await page.setInputFiles('#fileInput', sample('03-rotated-90'));
    await waitText('#batchSummary', /5 sheets/);
    await page.click('#batchGrade');
    await waitText('#batchSummary', /1 ready to save/);
    await page.click('nav a[href="#results"]');
    await page.waitForFunction(() => document.querySelectorAll('#resultList > li').length >= 4);
    await waitText('#resultList', /01-clean-dark/);
    return 'saved 3 of 5, 1 unreadable';
  });
  await step('delete one result; Reset app data: cancel keeps, confirm erases', async () => {
    await page.goto(site.url + '/index.html#results');
    await page.click('button[aria-label="Delete result for Keyboard User"]');
    await page.click('#confirmYes');
    await page.waitForFunction(() => !document.querySelector('#resultList').textContent.includes('Keyboard User'));
    await page.click('#resetButton');
    await page.click('#confirm button[value=cancel]');
    await waitText('#resultList', /=Test Student/);
    await page.click('#resetButton');
    await page.click('#confirmYes');
    await waitText('#resultList', /No saved results/);
    await page.reload();
    await page.waitForFunction(() => document.querySelector('#keyList').textContent.includes('No answer keys'));
  });
  await step('blocked opencv.js shows Retry, then recovers', async () => {
    const fresh = await browser.newContext({ serviceWorkers: 'block' });
    const p = await fresh.newPage();
    await p.route('**/opencv.js', (r) => r.abort());
    await p.goto(site.url + '/index.html');
    await p.waitForSelector('#engineRetry:not([hidden])', { timeout: 30000 });
    await p.unroute('**/opencv.js');
    await p.click('#engineRetry');
    await p.waitForFunction(() => document.querySelector('#engine').textContent === 'Grader ready.', null, { timeout: 30000 });
    await fresh.close();
  });
  await step('database: quota error, blocked upgrade, newer version', async () => {
    const out = await page.evaluate(async () => {
      const { openDatabase } = await import('./db.js');
      const wait = (r) => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
      // Newer stored version -> "version" error.
      (await wait(indexedDB.open('t-newer', 5))).close();
      const newer = await openDatabase({ name: 't-newer' }).then(() => 'opened', (e) => e.code);
      // A later upgrade elsewhere: our connection must close itself and report it.
      let told = false;
      const db = await openDatabase({ name: 't-change', onVersionChange: () => { told = true; } });
      let blocked = false;
      const up = indexedDB.open('t-change', 2); up.onblocked = () => { blocked = true; };
      (await wait(up)).close();
      const after = await db.listKeys().then(() => 'worked', (e) => e.code);
      // Simulated quota failure (a real full disk was not produced).
      const q = await openDatabase({ name: 't-quota' });
      const add = IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put = () => { throw new DOMException('full', 'QuotaExceededError'); };
      const quota = await q.saveKey({ name: 'k', answers: Array(20).fill('A') }).then(() => 'saved', (e) => e.code);
      IDBObjectStore.prototype.put = add;
      return { newer, told, blocked, after, quota };
    });
    assert.deepStrictEqual(out, { newer: 'version', told: true, blocked: false, after: 'closed', quota: 'quota' });
  });
  await step('no page errors and no off-site requests', async () => {
    const real = problems.filter((p) => !/ERR_INTERNET_DISCONNECTED|ERR_CONNECTION_REFUSED/.test(p));
    assert.deepStrictEqual(real, []);
    assert.deepStrictEqual(offsite, []);
  });
  await step('offline file list matches public/', async () => {
    const listed = [...fs.readFileSync('public/sw.js', 'utf8').matchAll(/^ {2}'([^']+)',$/gm)].map((m) => m[1]).filter((f) => f !== './').sort();
    const actual = fs.readdirSync('public', { recursive: true }).filter((f) => fs.statSync(path.join('public', f)).isFile() && f !== 'sw.js').map((f) => f.split(path.sep).join('/')).sort();
    assert.deepStrictEqual(listed, actual);
  });
  await browser.close(); site.close();
  console.log(failed ? `${failed} FAILED` : 'ALL PASSED', '| screenshots in', shots);
  process.exitCode = failed ? 1 : 0;
})();
