// Tiny static server for tests: serves public/, plus the sample images under /__samples/.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.md': 'text/plain' };
module.exports = function serve(port = 0) {
  const root = path.resolve(__dirname, '../public');
  const server = http.createServer((req, res) => {
    let url = decodeURIComponent(req.url.split('?')[0]);
    if (url === '/__blank') { res.writeHead(200, { 'content-type': 'text/html' }); return res.end('<!doctype html>'); }
    if (url === '/') url = '/index.html';
    const base = url.startsWith('/__samples/') ? path.join(__dirname, 'samples') : root;
    const file = path.join(base, url.replace('/__samples/', '/'));
    if (!file.startsWith(base) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((ok) => server.listen(port, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${server.address().port}`, close: () => { server.closeAllConnections(); server.close(); } })));
};
