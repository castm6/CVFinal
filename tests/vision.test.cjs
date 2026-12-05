// Runs the real pipeline with the real opencv.js inside a real Web Worker. Run: node tests/vision.test.cjs
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const serve = require('./serve.cjs');
const Rules = require('../public/vision/classify.js');
const expected = JSON.parse(fs.readFileSync(path.join(__dirname, 'samples/expected.json')));

(async () => {
  const site = await serve();
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto(site.url + '/__blank');
  await page.evaluate(async () => {
    const source = `importScripts(location.origin+'/vision/layout.js', location.origin+'/vision/pipeline.js', location.origin+'/vendor/opencv-4.13.0/opencv.js');
      let api; cv.then((m) => { delete m.then; api = m; postMessage('ready'); });
      onmessage = ({ data }) => { try { postMessage(BubblePipeline.analyze(api, data.image, data.options)); } catch (e) { postMessage({ thrown: String(e && e.message || e) }); } };`;
    window.w = new Worker(URL.createObjectURL(new Blob([source], { type: 'text/javascript' })));
    await new Promise((ok, no) => { w.onmessage = () => ok(); w.onerror = (e) => no(new Error(e.message)); });
    window.run = async (url, options = {}) => {
      const bmp = await createImageBitmap(await (await fetch(url)).blob());
      const c = new OffscreenCanvas(bmp.width, bmp.height), g = c.getContext('2d');
      g.drawImage(bmp, 0, 0);
      const image = g.getImageData(0, 0, c.width, c.height);
      return new Promise((ok) => { w.onmessage = ({ data }) => { if (data.sheet) data.sheet = { bytes: data.sheet.buffer.byteLength }; ok(data); }; w.postMessage({ image, options }); });
    };
  });
  let failed = 0, matched = 0, total = 0;
  const heap = [];
  for (const [name, want] of Object.entries(expected)) {
    const r = await page.evaluate((u) => run(u), `/__samples/${name}.jpg`);
    let note;
    if (r.thrown) note = 'threw ' + r.thrown;
    else if (want.reject) note = r.ok ? 'graded a sheet that should be rejected' : r.reason !== want.reject ? `reason ${r.reason}` : '';
    else if (!r.ok) { note = 'rejected: ' + r.reason; total += 20; }
    else {
      const got = Rules.classifySheet(r.darkness, Rules.DEFAULT_FILL).map((d) => d.choice || d.status);
      const wrong = got.flatMap((g, i) => (g === want.expected[i] ? [] : [`q${i + 1} want ${want.expected[i]} got ${g}`]));
      matched += 20 - wrong.length; total += 20;
      note = wrong.join('; ');
      if (want.rotation !== undefined && r.rotation !== want.rotation) note += ` rotation ${r.rotation}, want ${want.rotation}`;
    }
    if (r.mem && r.mem.liveHandles !== 0) note += ' LEAKED handles';
    if (note) failed++;
    console.log(note ? 'FAIL' : 'PASS', name, note, r.rotation !== undefined ? `(rotation ${r.rotation})` : '');
  }
  console.log(`answers matched: ${matched}/${total}`);
  // Manual markers: correct points work, wrong points give no grade.
  const auto = await page.evaluate(() => run('/__samples/01-clean-dark.jpg'));
  const manual = await page.evaluate((c) => run('/__samples/01-clean-dark.jpg', { corners: c }), [...auto.corners].reverse());
  const bad = await page.evaluate(() => run('/__samples/01-clean-dark.jpg', { corners: [{ x: 300, y: 300 }, { x: 700, y: 300 }, { x: 700, y: 900 }, { x: 300, y: 900 }] }));
  const asLabels = (r) => JSON.stringify(Rules.classifySheet(r.darkness, Rules.DEFAULT_FILL));
  const okManual = manual.ok && manual.cornersSource === 'manual' && asLabels(manual) === asLabels(auto); // snapping may move points a pixel, so compare answers, not raw numbers
  const okBad = !bad.ok && bad.reason === 'markers_mismatch' && !bad.darkness;
  console.log(okManual ? 'PASS' : 'FAIL', 'manual markers');
  console.log(okBad ? 'PASS' : 'FAIL', 'wrong manual markers rejected', bad.reason || '');
  failed += !okManual + !okBad;
  // Sloppy hand placement: every point off by about 25 px in a different direction. Snapping should fix it.
  const offsets = [[-26, -18], [22, -24], [25, 20], [-20, 27]];
  for (const name of ['01-clean-dark', '06-tilted-20deg', '07-steep-angle-shadow', '03-rotated-90']) {
    const base = await page.evaluate((u) => run(u), `/__samples/${name}.jpg`);
    const sloppy = base.corners.map((c, i) => ({ x: c.x + offsets[i][0], y: c.y + offsets[i][1] }));
    const withSnap = await page.evaluate(([u, c]) => run(u, { corners: c }), [`/__samples/${name}.jpg`, sloppy]);
    const noSnap = await page.evaluate(([u, c]) => run(u, { corners: c, snap: false }), [`/__samples/${name}.jpg`, sloppy]);
    const answers = (r) => (r.ok ? Rules.classifySheet(r.darkness, Rules.DEFAULT_FILL).map((d) => d.choice || d.status) : []);
    const want = expected[name].expected;
    const hit = (r) => answers(r).filter((a, i) => a === want[i]).length;
    const okSnap = withSnap.ok && hit(withSnap) === 20 && withSnap.snapped === 4;
    console.log(okSnap ? 'PASS' : 'FAIL', `sloppy markers ${name}: snapped ${hit(withSnap)}/20 (without snapping ${hit(noSnap)}/20)`);
    failed += !okSnap;
  }
  // Repeated jobs in one worker: a leak of one image per job would grow the heap.
  for (let i = 1; i <= 220; i++) {
    const r = await page.evaluate((n) => run(`/__samples/${n % 11 === 0 ? '09-missing-marker' : '01-clean-dark'}.jpg`), i);
    if (r.thrown || r.mem.liveHandles !== 0) { console.log('FAIL repeat', i, r.thrown); failed++; break; }
    if (i === 1 || i === 110 || i === 220) heap.push(r.mem.heapBytes / 1048576);
  }
  const stable = heap.length === 3 && heap[2] === heap[0];
  console.log(stable ? 'PASS' : 'FAIL', '220 repeated jobs, heap MiB at 1/110/220:', heap.join(' / '));
  failed += !stable;
  await browser.close(); site.close();
  console.log(failed ? `${failed} FAILED` : 'ALL PASSED');
  process.exitCode = failed ? 1 : 0;
})();
