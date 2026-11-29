// Offline support. Bump the version on every release that changes any file.
const CACHE = 'bubble-grader-v1';
const FILES = [
  './',
  'app.js',
  'db.js',
  'how-it-works.html',
  'index.html',
  'resources.html',
  'sheet.html',
  'styles/app.css',
  'ui/camera.js',
  'ui/dom.js',
  'ui/markers.js',
  'vendor/opencv-4.13.0/NOTICE.md',
  'vendor/opencv-4.13.0/opencv.js',
  'vision/classify.js',
  'vision/layout.js',
  'vision/pipeline.js',
  'worker-client.js',
  'worker.js',
];
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'no-cache' })))));
});
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('bubble-grader-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  event.respondWith(caches.open(CACHE)
    .then((c) => c.match(request, { ignoreSearch: request.mode === 'navigate' }))
    .then((hit) => hit || fetch(request)));
});
