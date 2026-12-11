// App wiring: views, grading flow, answer keys, results.
import { createGradeClient } from './worker-client.js';
import { openDatabase } from './db.js';
import { $, el, say, confirmAction, download } from './ui/dom.js';
import { createMarkerEditor } from './ui/markers.js';
import { setupCamera } from './ui/camera.js';

const Rules = window.ClassifyRules, Layout = window.SheetLayout;
const MAX_SIDE = 2500;
const state = { keys: [], image: null, result: null, key: null, corrections: {}, fill: Rules.DEFAULT_FILL, sheetImage: null, generation: 0, saved: false, urls: [], batchItem: null };
const batch = { items: [], running: false, stop: false, dirty: false }; // a pile of sheets graded one after another
const MAX_BATCH = 60;
const BATCH_FAILS = {
  markers_not_found: 'Could not find the four black squares',
  markers_mismatch: 'The markers did not line up',
  orientation_failed: 'Could not tell which way up it is',
  unreadable: 'Could not open this as a photo',
};
const selectedKey = () => state.keys.find((k) => String(k.id) === $('keySelect').value) || null;
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

let db = null;

const DB_TEXT = {
  quota: 'Not enough storage space. Your result is still here. Export, then delete old results.',
  version: 'Saved data comes from a newer version of this app. Reload to get the latest version.',
  unavailable: 'This browser will not allow storage, so nothing can be saved.',
  closed: 'The app was updated in another tab. Reload this page.',
};
const dbText = (err) => DB_TEXT[err.code] || err.message || 'Storage failed.';

// ---------- Engine ----------
let loadedOnce = false;
const client = createGradeClient({
  onState: ({ state: s }) => {
    queueMicrotask(() => {
      if (s === 'ready') loadedOnce = true;
      $('engine').textContent = s === 'ready' ? 'Grader ready.' : s === 'busy' ? 'Reading the sheet…'
        : s === 'failed' ? 'Could not load the grader. Check your connection, then retry.' : loadedOnce ? 'Restarting the grader…' : 'Getting the grader ready…';
      $('engine').className = `status ${s === 'failed' ? 'bad' : ''}`;
      $('engineRetry').hidden = s !== 'failed';
      updateGradeButton();
    });
  },
});
$('engineRetry').addEventListener('click', () => client.retry());
if (new URLSearchParams(location.search).get('test') === '1') window.__test = { client };

function updateGradeButton() {
  $('gradeButton').disabled = !(client.state === 'ready' && state.image && $('keySelect').value) || batch.running;
  renderBatch();
}

// ---------- Views ----------
function showView(focus) {
  const name = ['grade', 'keys', 'results'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'grade';
  for (const section of document.querySelectorAll('[data-view]')) section.hidden = section.dataset.view !== name;
  if (name !== 'grade') stopCamera();
  if (name === 'results') renderResults();
  if (focus) $(`view-${name}`).querySelector('h1').focus();
}
addEventListener('hashchange', () => showView(true));

// ---------- Photo input ----------
const editor = createMarkerEditor($('photo'), $('handles'), () => {});
let cameraShots = 0;
const stopCamera = setupCamera((canvas, several) => {
  if (!several) { state.batchItem = null; usePhoto(canvas); return; }
  // "Take several photos": each frame becomes a file in the batch, and the camera stays open.
  canvas.toBlob((blob) => {
    if (!blob) return say('inputMessage', 'That photo could not be saved. Try again.');
    addToBatch([new File([blob], `Camera photo ${++cameraShots}.jpg`, { type: 'image/jpeg' })], { focus: false });
  }, 'image/jpeg', 0.92);
});

function clearReview() {
  state.generation++;
  state.result = null; state.corrections = {}; state.sheetImage = null; state.saved = false;
  $('review').hidden = true;
  say('gradeMessage', ''); say('saveMessage', '');
}
function usePhoto(source) {
  clearReview();
  const scale = Math.min(1, MAX_SIDE / Math.max(source.width, source.height));
  const canvas = $('photo');
  canvas.width = Math.round(source.width * scale);
  canvas.height = Math.round(source.height * scale);
  const g = canvas.getContext('2d', { willReadFrequently: true });
  g.drawImage(source, 0, 0, canvas.width, canvas.height);
  state.image = g.getImageData(0, 0, canvas.width, canvas.height);
  setManual(false);
  $('photoArea').hidden = false;
  say('inputMessage', '');
  updateGradeButton();
}
function setManual(on) {
  if (on) editor.show(); else editor.hide();
  $('manualButton').hidden = on;
  $('autoButton').hidden = !on;
}
$('fileButton').addEventListener('click', () => $('fileInput').click());
$('fileInput').addEventListener('change', async () => {
  const files = [...$('fileInput').files];
  $('fileInput').value = '';
  if (!files.length) return;
  stopCamera();
  // Several photos, or a batch already started: they go into the batch. One photo on its own works as before.
  if (files.length > 1 || batch.items.length) { addToBatch(files); return; }
  try {
    const bitmap = await createImageBitmap(files[0], { imageOrientation: 'from-image' });
    state.batchItem = null;
    usePhoto(bitmap);
    bitmap.close();
  } catch {
    say('inputMessage', 'That file could not be opened as a photo. Try a JPEG or PNG.');
  }
});
$('manualButton').addEventListener('click', () => { clearReview(); setManual(true); });
$('autoButton').addEventListener('click', () => { clearReview(); setManual(false); });

// ---------- Grading ----------
const REJECTED = {
  markers_not_found: 'Could not find all four black squares, so there is no grade. Retake the photo or place the markers yourself.',
  markers_mismatch: 'Those points are not on the four black squares, so there is no grade. Adjust them or retake the photo.',
  orientation_failed: 'Could not tell which way up the sheet is, so there is no grade. Take a new photo that shows the bar beside the top-left square.',
};
$('gradeButton').addEventListener('click', async () => {
  const corners = editor.points;
  clearReview();
  const mine = state.generation;
  const keyId = Number($('keySelect').value);
  const key = state.keys.find((k) => k.id === keyId);
  say('gradeMessage', 'Reading the sheet…', '');
  try {
    const result = await client.grade(state.image, { corners });
    if (mine !== state.generation) return; // the photo changed while grading
    if (!result.ok) {
      say('gradeMessage', REJECTED[result.reason]);
      if (result.reason === 'markers_not_found' && !corners) setManual(true);
      return;
    }
    state.result = result;
    state.key = { id: key.id, name: key.name, answers: [...key.answers] };
    state.sheetImage = new ImageData(new Uint8ClampedArray(result.sheet.buffer), result.sheet.width, result.sheet.height);
    say('gradeMessage', '');
    $('review').hidden = false;
    $('studentName').value = state.batchItem ? state.batchItem.name : '';
    renderReview();
    $('reviewTitle').focus();
  } catch (err) {
    if (mine !== state.generation) return;
    say('gradeMessage', err.code === 'job_timeout' ? 'Grading took too long, so the grader was restarted. Try again.' : 'Something went wrong while reading the sheet. Try again or retake the photo.');
  }
});

function current() {
  const detected = Rules.classifySheet(state.result.darkness, state.fill);
  const finals = Rules.finalAnswers(detected, state.corrections);
  return { detected, finals, review: Rules.needsReview(detected, state.corrections), ...Rules.scoreSheet(finals, state.key.answers) };
}
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

function renderReview() {
  const now = current();
  state.saved = false;
  $('score').textContent = now.review.length ? `${now.score} / ${now.total} so far` : `${now.score} / ${now.total}`;
  $('timing').textContent = `Processing time: ${Math.round(state.result.processMs)} ms. Key: ${state.key.name}. Markers: ${state.result.cornersSource === 'auto' ? 'found automatically' : 'placed by hand'}.`;
  say('reviewStatus', now.review.length ? `Check ${now.review.length} unclear answer${now.review.length > 1 ? 's' : ''} before saving.` : 'All answers are ready to save.', now.review.length ? 'bad' : 'good');
  $('saveButton').disabled = now.review.length > 0 || !db;
  const focused = document.activeElement && document.activeElement.dataset.question;
  $('answers').replaceChildren(...now.detected.map((d, i) => {
    const corrected = has(state.corrections, i);
    const final = now.finals[i];
    const right = final === state.key.answers[i];
    const select = el('select', { ariaLabel: `Question ${i + 1} answer` });
    select.dataset.question = String(i);
    select.append(el('option', { value: 'keep', textContent: d.status === 'unclear' ? 'Choose…' : 'As detected' }),
      ...Layout.choices.map((c) => el('option', { value: c, textContent: `Set to ${c}` })), el('option', { value: 'none', textContent: 'No valid answer' }));
    select.value = corrected ? state.corrections[i] || 'none' : 'keep';
    select.addEventListener('change', () => {
      if (select.value === 'keep') delete state.corrections[i];
      else state.corrections[i] = select.value === 'none' ? null : select.value;
      say('saveMessage', '');
      renderReview();
    });
    const found = d.status === 'answered' ? d.choice : d.status;
    const text = `${i + 1}. ${corrected ? `Changed to ${final || 'no answer'} (detected ${found})` : `Detected ${found}`}. ${d.status === 'unclear' && !corrected ? 'Needs review.' : right ? 'Correct.' : `Wrong, key is ${state.key.answers[i]}.`}`;
    const item = el('li', {}, el('span', { textContent: text }), select);
    if (d.status !== 'answered' || corrected) item.className = 'flag';
    return item;
  }));
  if (focused !== undefined && focused !== null) { const again = $('answers').querySelector(`[data-question="${focused}"]`); if (again) again.focus(); }
  drawSheet(now);
}

function drawSheet(now) {
  const canvas = $('sheetCanvas');
  canvas.width = Layout.width; canvas.height = Layout.height;
  const g = canvas.getContext('2d');
  g.putImageData(state.sheetImage, 0, 0);
  g.lineWidth = 5;
  now.detected.forEach((d, i) => {
    const final = now.finals[i];
    if (final) {
      const { x, y } = Layout.bubble(i, Layout.choices.indexOf(final));
      g.strokeStyle = final === state.key.answers[i] ? '#12833a' : '#c4231a';
      g.beginPath();
      if (final === state.key.answers[i]) g.arc(x, y, 19, 0, 2 * Math.PI);
      else { g.moveTo(x - 15, y - 15); g.lineTo(x + 15, y + 15); g.moveTo(x + 15, y - 15); g.lineTo(x - 15, y + 15); }
      g.stroke();
    }
    if ((d.status !== 'answered' && !has(state.corrections, i))) {
      g.strokeStyle = '#b35c00'; g.setLineDash([10, 6]);
      g.strokeRect(236, 160 + 42 * i, Layout.bubble(i, 3).x - 212, 40);
      g.setLineDash([]);
    }
  });
}

// ---------- Threshold ----------
const slider = $('threshold');
Object.assign(slider, { min: Rules.FILL_MIN, max: Rules.FILL_MAX, step: Rules.FILL_STEP });
function setFill(value, persist) {
  state.fill = Math.min(Rules.FILL_MAX, Math.max(Rules.FILL_MIN, Number(value) || Rules.DEFAULT_FILL));
  slider.value = state.fill;
  $('thresholdValue').textContent = `${Math.round(state.fill * 100)}%`;
  if (persist && db) db.setSetting('fillThreshold', state.fill).catch((e) => say('appMessage', dbText(e)));
  if (state.result) renderReview(); // re-grades from stored darkness; no vision work
  renderBatch();
}
slider.addEventListener('input', () => setFill(slider.value, false));
slider.addEventListener('change', () => setFill(slider.value, true));
$('thresholdReset').addEventListener('click', () => setFill(Rules.DEFAULT_FILL, true));

// ---------- Save ----------
const toBlob = (imageData, type) => {
  const canvas = el('canvas', { width: imageData.width, height: imageData.height });
  canvas.getContext('2d').putImageData(imageData, 0, 0);
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not prepare the image.'))), type, 0.85));
};
$('saveButton').addEventListener('click', async () => {
  if (state.saved) return;
  const name = $('studentName').value.trim();
  if (!name) { say('saveMessage', 'Enter a student or sheet name.'); return $('studentName').focus(); }
  const mine = state.generation;
  const now = current();
  $('saveButton').disabled = true;
  try {
    const [original, sheet] = await Promise.all([toBlob(state.image, 'image/jpeg'), toBlob(state.sheetImage, 'image/png')]);
    await db.saveResult({ keyId: state.key.id, keySnapshot: { name: state.key.name, answers: state.key.answers }, studentName: name, createdAt: Date.now(),
      detected: now.detected, corrections: { ...state.corrections }, darkness: state.result.darkness, threshold: state.fill, score: now.score, total: now.total,
      ms: state.result.processMs, cornersSource: state.result.cornersSource, original, sheet });
    if (mine !== state.generation) return;
    state.saved = true;
    if (state.batchItem) { Object.assign(state.batchItem, { name, saved: { score: now.score, total: now.total } }); state.batchItem.ui.name.value = name; renderBatch(); }
    say('saveMessage', `Saved ${name}: ${now.score} / ${now.total}.`, 'good');
    db.requestPersistence().catch(() => {});
  } catch (err) {
    say('saveMessage', dbText(err));
    $('saveButton').disabled = false;
  }
});

// ---------- Answer keys ----------
let editingId = null;
async function refreshKeys() {
  state.keys = await db.listKeys();
  const select = $('keySelect'), previous = select.value;
  select.replaceChildren(...(state.keys.length ? state.keys.map((k) => el('option', { value: k.id, textContent: k.name })) : [el('option', { value: '', textContent: 'Create an answer key first' })]));
  if (state.keys.some((k) => String(k.id) === previous)) select.value = previous;
  $('keyList').replaceChildren(...(state.keys.length ? state.keys.map((k) => {
    const edit = el('button', { type: 'button', textContent: 'Edit', ariaLabel: `Edit ${k.name}` });
    edit.addEventListener('click', () => openKeyForm(k));
    const remove = el('button', { type: 'button', textContent: 'Delete', className: 'danger', ariaLabel: `Delete ${k.name}` });
    remove.addEventListener('click', async () => {
      if (!await confirmAction(`Delete answer key "${k.name}"?`, 'You can’t undo this. Saved results keep their own copy of the answers.', 'Delete')) return;
      try { await db.deleteKey(k.id); if (editingId === k.id) $('keyForm').hidden = true; await refreshKeys(); } catch (e) { say('appMessage', dbText(e)); }
    });
    return el('li', {}, el('span', { textContent: k.name }), el('span', {}, edit, ' ', remove));
  }) : [el('li', { textContent: 'No answer keys yet.' })]));
  updateGradeButton();
}
$('keySelect').addEventListener('change', () => { clearReview(); updateGradeButton(); }); // updateGradeButton also refreshes the batch scores
$('keyGrid').replaceChildren(...Array.from({ length: Layout.questions }, (_, q) => el('fieldset', {}, el('legend', { textContent: `${q + 1}.` }),
  ...Layout.choices.map((c) => el('label', {}, el('input', { type: 'radio', name: `q${q}`, value: c }), c)))));
function openKeyForm(key) {
  editingId = key ? key.id : null;
  $('keyForm').reset();
  $('keyFormTitle').textContent = key ? 'Edit answer key' : 'New answer key';
  if (key) { $('keyName').value = key.name; key.answers.forEach((a, q) => { $('keyForm').querySelector(`input[name=q${q}][value=${a}]`).checked = true; }); }
  say('keyMessage', '');
  $('keyForm').hidden = false;
  $('keyName').focus();
}
$('newKey').addEventListener('click', () => openKeyForm(null));
$('keyCancel').addEventListener('click', () => { $('keyForm').hidden = true; $('newKey').focus(); });
$('keyForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!db) return say('keyMessage', 'Storage is not available.');
  const data = new FormData($('keyForm'));
  const answers = Array.from({ length: Layout.questions }, (_, q) => data.get(`q${q}`));
  const missing = answers.flatMap((a, q) => (a ? [] : [q + 1]));
  if (missing.length) return say('keyMessage', `Choose an answer for question ${missing.join(', ')}.`);
  try {
    const id = await db.saveKey({ id: editingId, name: $('keyName').value, answers });
    $('keyForm').hidden = true;
    clearReview();
    await refreshKeys();
    $('keySelect').value = String(id);
    updateGradeButton();
    $('newKey').focus();
  } catch (e) { say('keyMessage', dbText(e)); }
});

// ---------- Results ----------
async function renderResults() {
  if (!db) return;
  try {
    const results = await db.listResults();
    state.urls.splice(0).forEach((u) => URL.revokeObjectURL(u));
    $('resultList').replaceChildren(...(results.length ? results.map((r) => {
      const view = el('button', { type: 'button', textContent: 'View sheet', ariaLabel: `View sheet for ${r.studentName}` });
      const remove = el('button', { type: 'button', textContent: 'Delete', className: 'danger', ariaLabel: `Delete result for ${r.studentName}` });
      const changed = Object.keys(r.corrections).map((i) => Number(i) + 1);
      const item = el('li', {}, el('span', {}, el('strong', { textContent: `${r.studentName}: ${r.score} / ${r.total}` }), el('br'),
        el('span', { className: 'muted', textContent: `${r.keySnapshot.name}, ${new Date(r.createdAt).toLocaleString()}${changed.length ? `, changed by hand: ${changed.join(', ')}` : ''}` })), el('span', {}, view, ' ', remove));
      view.addEventListener('click', () => {
        const open = item.querySelector('img');
        if (open) { open.remove(); view.textContent = 'View sheet'; return; }
        const url = URL.createObjectURL(r.sheet);
        state.urls.push(url);
        item.append(el('img', { src: url, alt: `Flattened sheet for ${r.studentName}` }));
        view.textContent = 'Hide sheet';
      });
      remove.addEventListener('click', async () => {
        if (!await confirmAction(`Delete the result for "${r.studentName}"?`, 'This result is only stored in this browser. You can’t undo this.', 'Delete')) return;
        try { await db.deleteResult(r.id); await renderResults(); } catch (e) { say('appMessage', dbText(e)); }
      });
      return item;
    }) : [el('li', { textContent: 'No saved results yet.' })]));
    const use = await db.estimate();
    $('usage').textContent = use ? `This site is using about ${(use.usage / 1048576).toFixed(1)} MB of browser storage.` : '';
  } catch (e) { say('appMessage', dbText(e)); }
}
for (const kind of ['csv', 'json']) {
  $(kind === 'csv' ? 'exportCsv' : 'exportJson').addEventListener('click', async () => {
    try { download(`bubble-grader.${kind}`, (await db.exportData())[kind], kind === 'csv' ? 'text/csv' : 'application/json'); } catch (e) { say('appMessage', dbText(e)); }
  });
}
$('resetButton').addEventListener('click', async () => {
  if (!await confirmAction('Reset app data?', 'This permanently erases all answer keys, results and settings in this browser. Cancel and export first if you want a copy of your scores.', 'Erase everything')) return;
  try {
    await db.resetAll();
    clearReview();
    $('keyForm').hidden = true;
    setFill(Rules.DEFAULT_FILL, false);
    await refreshKeys();
    await renderResults();
  } catch (e) { say('appMessage', dbText(e)); }
});

// ---------- Batch: many sheets, one answer key ----------
// Decode a file and shrink it the same way a single photo is shrunk. Nothing is kept: big photos would fill memory.
async function decodeFile(file) {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  try {
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = el('canvas', { width: Math.round(bitmap.width * scale), height: Math.round(bitmap.height * scale) });
    const g = canvas.getContext('2d', { willReadFrequently: true });
    g.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return g.getImageData(0, 0, canvas.width, canvas.height);
  } finally { bitmap.close(); }
}

function makeItem(file) {
  const base = file.name.replace(/\.[^.]*$/, '').slice(0, 80) || 'Sheet';
  const item = { file, name: base, status: 'waiting', reason: '', note: '', result: null, saved: null };
  const name = el('input', { type: 'text', value: base, maxLength: 80, autocomplete: 'off', ariaLabel: `Name for ${file.name}` });
  name.addEventListener('input', () => { item.name = name.value; renderBatch(); });
  const status = el('span', { className: 'state' });
  const open = el('button', { type: 'button' });
  open.addEventListener('click', () => openBatchItem(item));
  const remove = el('button', { type: 'button', textContent: 'Remove', className: 'danger', ariaLabel: `Remove ${file.name} from the batch` });
  remove.addEventListener('click', () => {
    if (batch.running) return;
    batch.items.splice(batch.items.indexOf(item), 1);
    if (state.batchItem === item) state.batchItem = null;
    batch.dirty = true; renderBatch();
  });
  item.ui = { name, status, open, remove, li: el('li', { className: 'batchrow' }, name, status, el('span', {}, open, ' ', remove)) };
  return item;
}

function addToBatch(files, { focus = true } = {}) {
  const take = files.slice(0, Math.max(0, MAX_BATCH - batch.items.length));
  take.forEach((file) => batch.items.push(makeItem(file)));
  batch.dirty = true;
  say('batchMessage', take.length < files.length ? `A batch holds up to ${MAX_BATCH} sheets, so ${plural(files.length - take.length, 'photo')} were left out. Grade and save this batch, then add the rest.` : '', 'bad');
  renderBatch();
  if (focus) $('batchTitle').focus();
}

// Score and review list for one graded sheet, worked out from its stored darkness (no vision work).
function infoFor(item) {
  const key = selectedKey();
  if (!item.result || !key) return null;
  const detected = Rules.classifySheet(item.result.darkness, state.fill);
  return { detected, key, review: Rules.needsReview(detected, {}), ...Rules.scoreSheet(Rules.finalAnswers(detected, {}), key.answers) };
}

function describe(item) {
  if (item.saved) return { kind: 'saved', text: `Saved: ${item.saved.score} / ${item.saved.total}`, action: 'View' };
  if (item.status === 'reading') return { kind: 'reading', text: 'Reading…', action: null };
  if (item.status === 'failed') return { kind: 'failed', text: `${BATCH_FAILS[item.reason] || 'Could not read this sheet'}`, action: item.reason === 'unreadable' ? null : 'Fix by hand' };
  if (item.status === 'graded') {
    const info = infoFor(item);
    if (!info) return { kind: 'ready', text: 'Graded. Choose an answer key to see the score.', action: 'Review' };
    if (info.review.length) return { kind: 'review', text: `Needs a look: ${plural(info.review.length, 'unclear answer')}`, action: 'Review' };
    return { kind: 'ready', text: `${info.score} / ${info.total}`, action: 'Review' };
  }
  return { kind: 'waiting', text: item.note || 'Waiting', action: null };
}

function renderBatch() {
  const items = batch.items;
  $('batch').hidden = items.length === 0;
  if (batch.dirty) { $('batchList').replaceChildren(...items.map((i) => i.ui.li)); batch.dirty = false; }
  const count = { waiting: 0, ready: 0, review: 0, failed: 0, saved: 0, unnamed: 0 };
  for (const item of items) {
    const d = describe(item);
    count[d.kind] = (count[d.kind] || 0) + 1;
    if (d.kind === 'ready' && !item.name.trim()) count.unnamed++;
    item.ui.status.textContent = d.text;
    item.ui.status.className = `state ${d.kind === 'review' ? 'review' : d.kind === 'failed' ? 'bad' : d.kind === 'saved' ? 'good' : ''}`;
    item.ui.open.hidden = !d.action;
    if (d.action) { item.ui.open.textContent = d.action; item.ui.open.ariaLabel = `${d.action}: ${item.file.name}`; }
    item.ui.open.disabled = batch.running;
    item.ui.remove.disabled = batch.running;
  }
  const parts = [];
  if (count.ready) parts.push(`${count.ready} ready to save`);
  if (count.review) parts.push(`${count.review} need a look`);
  if (count.failed) parts.push(`${count.failed} could not be read`);
  if (count.saved) parts.push(`${count.saved} saved`);
  if (count.waiting) parts.push(`${count.waiting} waiting`);
  $('batchSummary').textContent = `${plural(items.length, 'sheet')}${parts.length ? ': ' + parts.join(', ') : ''}.${selectedKey() ? ` Answer key: ${selectedKey().name}.` : ' Choose an answer key above.'}`;
  const waiting = count.waiting || 0;
  $('batchGrade').textContent = waiting ? `Grade ${plural(waiting, 'sheet')}` : 'Grade all';
  $('batchGrade').disabled = batch.running || client.state !== 'ready' || !selectedKey() || !waiting;
  $('batchStop').hidden = !batch.running;
  $('batchSave').textContent = count.ready ? `Save ${count.ready} ready` : 'Save all ready';
  $('batchSave').disabled = batch.running || !db || !count.ready;
  $('batchAdd').disabled = batch.running;
  $('batchClear').disabled = batch.running;
}

async function gradeAll() {
  if (batch.running || !selectedKey()) return;
  batch.running = true; batch.stop = false;
  say('batchMessage', '');
  updateGradeButton();
  try {
    for (const item of batch.items.filter((i) => i.status === 'waiting')) {
      if (batch.stop) break;
      item.status = 'reading'; item.note = '';
      renderBatch();
      let image = null;
      try { image = await decodeFile(item.file); } catch { item.status = 'failed'; item.reason = 'unreadable'; renderBatch(); continue; }
      try {
        await client.whenReady();
        const r = await client.grade(image, {});
        if (!batch.items.includes(item)) continue;
        if (r.ok) {
          const sheet = new ImageData(new Uint8ClampedArray(r.sheet.buffer), r.sheet.width, r.sheet.height);
          item.result = { darkness: r.darkness, cornersSource: r.cornersSource, processMs: r.processMs, sheetBlob: await toBlob(sheet, 'image/png') };
          item.status = 'graded';
        } else { item.status = 'failed'; item.reason = r.reason; }
      } catch (err) {
        item.status = 'waiting';
        item.note = err.code === 'job_timeout' ? 'Took too long, so the grader restarted. Grade again.' : 'Something went wrong. Grade again.';
      }
      renderBatch();
    }
  } finally {
    batch.running = false;
    updateGradeButton();
  }
}

// Open one sheet in the normal review screen above, to fix markers or unclear answers by hand.
async function openBatchItem(item) {
  if (batch.running) return;
  if (item.saved) { location.hash = 'results'; return; }
  try {
    const bitmap = await createImageBitmap(item.file, { imageOrientation: 'from-image' });
    usePhoto(bitmap);
    bitmap.close();
  } catch { say('batchMessage', 'That file could not be opened as a photo.'); return; }
  state.batchItem = item;
  $('photoArea').scrollIntoView({ block: 'start' });
  if (item.status === 'failed') { setManual(true); say('gradeMessage', REJECTED[item.reason] || ''); }
  else if (!$('gradeButton').disabled) $('gradeButton').click();
}

async function saveAllReady() {
  const key = selectedKey();
  if (!key || !db || batch.running) return;
  batch.running = true;
  updateGradeButton();
  let saved = 0, review = 0, unnamed = 0, problem = '';
  try {
    for (const item of [...batch.items]) {
      const info = item.status === 'graded' && !item.saved ? infoFor(item) : null;
      if (!info) continue;
      if (info.review.length) { review++; continue; }
      const name = item.name.trim();
      if (!name) { unnamed++; continue; }
      const original = await toBlob(await decodeFile(item.file), 'image/jpeg');
      await db.saveResult({ keyId: key.id, keySnapshot: { name: key.name, answers: [...key.answers] }, studentName: name, createdAt: Date.now(),
        detected: info.detected, corrections: {}, darkness: item.result.darkness, threshold: state.fill, score: info.score, total: info.total,
        ms: item.result.processMs, cornersSource: item.result.cornersSource, original, sheet: item.result.sheetBlob });
      item.saved = { score: info.score, total: info.total };
      saved++;
      renderBatch();
    }
  } catch (err) { problem = dbText(err); }
  batch.running = false;
  if (saved) db.requestPersistence().catch(() => {});
  const notes = [saved ? `Saved ${plural(saved, 'sheet')}.` : '', review ? `${plural(review, 'sheet')} still need a look (use Review).` : '', unnamed ? `${plural(unnamed, 'sheet')} have no name.` : '', problem ? `${problem} Saved before that: ${saved}.` : ''].filter(Boolean);
  say('batchMessage', notes.join(' ') || 'Nothing to save yet.', problem || review || unnamed ? 'bad' : 'good');
  updateGradeButton();
}

$('batchGrade').addEventListener('click', gradeAll);
$('batchStop').addEventListener('click', () => { batch.stop = true; $('batchStop').disabled = true; });
$('batchSave').addEventListener('click', saveAllReady);
$('batchAdd').addEventListener('click', () => $('fileInput').click());
$('batchClear').addEventListener('click', async () => {
  const unsaved = batch.items.filter((i) => !i.saved && i.status === 'graded').length;
  if (unsaved && !await confirmAction('Clear this batch?', `${plural(unsaved, 'graded sheet')} have not been saved. Clearing removes them from this list. Saved results are not affected.`, 'Clear')) return;
  batch.items.length = 0; batch.dirty = true; state.batchItem = null;
  say('batchMessage', '');
  renderBatch();
});

// ---------- Start ----------
setFill(Rules.DEFAULT_FILL, false);
showView(false);
try {
  db = await openDatabase({
    onBlocked: () => say('appMessage', 'Close other tabs of this app so saved data can be updated.'),
    onVersionChange: () => say('appMessage', DB_TEXT.closed),
  });
  say('appMessage', '');
  setFill(await db.getSetting('fillThreshold', Rules.DEFAULT_FILL), false);
  await refreshKeys();
  showView(false);
} catch (err) {
  say('appMessage', dbText(err));
}
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => say('appMessage', 'Offline mode could not be set up.'));
