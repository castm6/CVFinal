// Page side of the worker: readiness, one job at a time, timeouts, and automatic restart.
const codeError = (code, message = code) => Object.assign(new Error(message), { code });

export function createGradeClient({ workerUrl = 'worker.js', startupTimeoutMs = 60000, jobTimeoutMs = 20000, onState = () => {} } = {}) {
  let worker = null, job = null, nextId = 0, startTimer = 0, waiters = [], loadInfo = null;
  const client = { state: 'loading' };

  const setState = (state, error) => { client.state = state; onState({ state, error }); };
  const stop = () => { clearTimeout(startTimer); if (worker) { worker.onmessage = worker.onerror = null; worker.terminate(); worker = null; } };
  const endJob = () => { const j = job; job = null; if (j) clearTimeout(j.timer); return j; };

  function startupFailed(error) {
    stop();
    setState('failed', error);
    waiters.splice(0).forEach((w) => w.reject(error));
  }
  function restart(error) { // a running job hung or crashed: replace the worker, never rerun the job
    const j = endJob();
    stop();
    start();
    if (j) j.reject(error);
  }
  function start() {
    loadInfo = null;
    setState('loading');
    worker = new Worker(workerUrl);
    const mine = worker;
    startTimer = setTimeout(() => startupFailed(codeError('load_timeout')), startupTimeoutMs);
    mine.onerror = (e) => {
      e.preventDefault();
      if (loadInfo) restart(codeError('worker_crashed', e.message));
      else startupFailed(codeError('load_failed', e.message));
    };
    mine.onmessage = ({ data }) => {
      if (mine !== worker) return;
      if (data.type === 'ready') {
        clearTimeout(startTimer);
        loadInfo = { loadMs: data.loadMs };
        setState('ready');
        waiters.splice(0).forEach((w) => w.resolve(loadInfo));
      } else if (data.type === 'init_error') startupFailed(codeError('load_failed', data.message));
      else if (job && data.id === job.id) {
        const j = endJob();
        setState('ready');
        if (data.type === 'done') j.resolve({ ...data.result, processMs: data.processMs });
        else j.reject(codeError(data.code, data.message));
      }
    };
  }
  function run(message, transfer, timeout) {
    if (client.state !== 'ready') return Promise.reject(codeError(client.state === 'busy' ? 'busy' : 'not_ready'));
    return new Promise((resolve, reject) => {
      const id = ++nextId;
      job = { id, resolve, reject, timer: setTimeout(() => restart(codeError('job_timeout')), timeout) };
      setState('busy');
      worker.postMessage({ ...message, id }, transfer);
    });
  }

  client.whenReady = () => (loadInfo ? Promise.resolve(loadInfo)
    : client.state === 'failed' ? Promise.reject(codeError('load_failed'))
    : new Promise((resolve, reject) => waiters.push({ resolve, reject })));
  client.grade = (image, { corners = null } = {}) => {
    const buffer = image.data.slice().buffer; // copy, so the caller keeps its pixels
    return run({ type: 'grade', width: image.width, height: image.height, buffer, corners }, [buffer], jobTimeoutMs);
  };
  client.debugHang = (ms = jobTimeoutMs) => run({ type: 'debug_hang' }, [], ms);
  client.retry = () => { if (client.state === 'failed') start(); };
  client.dispose = () => { const j = endJob(); stop(); if (j) j.reject(codeError('disposed')); setState('failed', codeError('disposed')); };
  start();
  return client;
}
