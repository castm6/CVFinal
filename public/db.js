// IndexedDB storage: answer keys, graded results, settings, and history.
const NAME = 'bubble-grader';
const VERSION = 1;
const STORES = ['answerKeys', 'results', 'settings', 'history'];

export class DbError extends Error {
  constructor(code, message = code) { super(message); this.name = 'DbError'; this.code = code; }
}
function toDbError(err) {
  if (err instanceof DbError) return err;
  const code = err && err.name === 'QuotaExceededError' ? 'quota' : err && err.name === 'VersionError' ? 'version' : 'aborted';
  return new DbError(code, (err && err.message) || code);
}

export function openDatabase({ name = NAME, onBlocked = () => {}, onVersionChange = () => {} } = {}) {
  return new Promise((resolve, reject) => {
    let request;
    try { request = indexedDB.open(name, VERSION); } catch (err) { return reject(new DbError('unavailable', String(err))); }
    request.onupgradeneeded = (event) => {
      const db = request.result;
      if (event.oldVersion < 1) {
        db.createObjectStore('answerKeys', { keyPath: 'id', autoIncrement: true }).createIndex('byName', 'name');
        const results = db.createObjectStore('results', { keyPath: 'id', autoIncrement: true });
        results.createIndex('byCreatedAt', 'createdAt');
        results.createIndex('byKey', 'keyId');
        db.createObjectStore('settings', { keyPath: 'key' });
        db.createObjectStore('history', { keyPath: 'id', autoIncrement: true }).createIndex('byAt', 'at');
      }
    };
    request.onblocked = () => onBlocked();
    request.onerror = () => { const e = toDbError(request.error); reject(e.code === 'aborted' ? new DbError('unavailable', e.message) : e); };
    request.onsuccess = () => resolve(wrap(request.result, onVersionChange));
  });
}

const CHOICES = ['A', 'B', 'C', 'D'];
const cleanName = (value) => {
  const name = typeof value === 'string' ? value.trim() : '';
  if (!name || name.length > 80) throw new DbError('invalid', 'A name of 1 to 80 characters is required.');
  return name;
};

export function toCsv(results) {
  const cell = (value) => {
    let s = value === null || value === undefined ? '' : String(value);
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // stop spreadsheets reading it as a formula
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const numbers = Array.from({ length: 20 }, (_, i) => i + 1);
  const header = ['id', 'date', 'name', 'answer_key', 'score', 'total', 'threshold', 'changed_questions', ...numbers.map((n) => `q${n}`), ...numbers.map((n) => `detected${n}`)];
  const rows = results.map((r) => {
    const changed = Object.keys(r.corrections).map(Number).sort((a, b) => a - b);
    return [r.id, new Date(r.createdAt).toISOString(), r.studentName, r.keySnapshot.name, r.score, r.total, r.threshold,
      changed.map((i) => i + 1).join(';'),
      ...r.detected.map((d, i) => (Object.prototype.hasOwnProperty.call(r.corrections, i) ? r.corrections[i] : d.choice) || ''),
      ...r.detected.map((d) => d.choice || d.status)];
  });
  return [header, ...rows].map((row) => row.map(cell).join(',')).join('\r\n') + '\r\n';
}

function wrap(db, onVersionChange) {
  let closed = false;
  const close = () => { closed = true; db.close(); };
  db.onversionchange = () => { close(); onVersionChange(); };

  // Runs `work` in one transaction and resolves only after it has completed.
  function tx(stores, mode, work) {
    return new Promise((resolve, reject) => {
      if (closed) return reject(new DbError('closed'));
      let transaction, output, thrown;
      try {
        transaction = db.transaction(stores, mode);
        transaction.oncomplete = () => resolve(output);
        transaction.onabort = () => reject(toDbError(thrown || transaction.error));
        work((n) => transaction.objectStore(n), (value) => { output = value; }, (err) => { thrown = err; transaction.abort(); });
      } catch (err) {
        thrown = err;
        try { transaction.abort(); } catch { reject(toDbError(err)); }
      }
    });
  }
  const read = (store, make) => tx([store], 'readonly', (s, done) => { const q = make(s(store)); q.onsuccess = () => done(q.result); });

  const api = {
    listKeys: async () => (await read('answerKeys', (s) => s.getAll())).sort((a, b) => a.name.localeCompare(b.name)),
    getKey: async (id) => (await read('answerKeys', (s) => s.get(id))) || null,
    async saveKey({ id, name, answers }) {
      const clean = cleanName(name);
      if (!Array.isArray(answers) || answers.length !== 20 || !answers.every((a) => CHOICES.includes(a))) throw new DbError('invalid', 'Choose A to D for all 20 questions.');
      const now = Date.now();
      return tx(['answerKeys'], 'readwrite', (s, done, abort) => {
        const store = s('answerKeys');
        const put = (record) => { const q = store.put(record); q.onsuccess = () => done(q.result); };
        if (id === undefined || id === null) return put({ name: clean, answers: [...answers], createdAt: now, updatedAt: now });
        const q = store.get(id);
        q.onsuccess = () => (q.result ? put({ ...q.result, name: clean, answers: [...answers], updatedAt: now }) : abort(new DbError('not_found')));
      });
    },
    deleteKey: (id) => tx(['answerKeys'], 'readwrite', (s) => s('answerKeys').delete(id)),
    async saveResult(record) {
      const studentName = cleanName(record.studentName);
      if (!Array.isArray(record.detected) || record.detected.length !== 20 || !record.corrections) throw new DbError('invalid', 'The result is incomplete.');
      if (record.detected.some((d, i) => d.status === 'unclear' && !Object.prototype.hasOwnProperty.call(record.corrections, i))) {
        throw new DbError('invalid', 'Review every unclear answer first.');
      }
      const { id: _ignored, ...rest } = record;
      return tx(['results', 'history'], 'readwrite', (s, done) => {
        const q = s('results').add({ ...rest, studentName, createdAt: record.createdAt || Date.now() });
        q.onsuccess = () => { done(q.result); s('history').add({ resultId: q.result, action: 'created', at: Date.now() }); };
      });
    },
    listResults: async () => (await read('results', (s) => s.index('byCreatedAt').getAll())).reverse(),
    getResult: async (id) => (await read('results', (s) => s.get(id))) || null,
    deleteResult: (id) => tx(['results', 'history'], 'readwrite', (s) => { s('results').delete(id); s('history').add({ resultId: id, action: 'deleted', at: Date.now() }); }),
    getSetting: async (key, fallback) => { const row = await read('settings', (s) => s.get(key)); return row ? row.value : fallback; },
    setSetting: (key, value) => tx(['settings'], 'readwrite', (s) => s('settings').put({ key, value })),
    async exportData() {
      const [answerKeys, results, history] = [await api.listKeys(), await api.listResults(), await read('history', (s) => s.getAll())];
      const slim = results.map(({ original, sheet, ...rest }) => rest);
      return { json: JSON.stringify({ app: 'bubble-sheet-grader', formatVersion: 1, exportedAt: new Date().toISOString(), answerKeys, results: slim, history }, null, 2), csv: toCsv(results) };
    },
    resetAll: () => tx(STORES, 'readwrite', (s) => STORES.forEach((n) => s(n).clear())),
    async estimate() { return navigator.storage && navigator.storage.estimate ? navigator.storage.estimate() : null; },
    async requestPersistence() { return navigator.storage && navigator.storage.persist ? navigator.storage.persist() : false; },
    close,
  };
  return api;
}
