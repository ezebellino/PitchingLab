import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';

// Only these public assets can be served; source, backups and dotfiles stay private.
const assets = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/index.html', ['index.html', 'text/html; charset=utf-8']],
  ['/app.js', ['app.js', 'text/javascript; charset=utf-8']],
  ['/style.css', ['style.css', 'text/css; charset=utf-8']],
]);
const loaded = new Map(await Promise.all([...assets].map(async ([route, [file, type]]) =>
  [route, { body: await readFile(new URL(`./dist/${file}`, import.meta.url)), type }]
)));
const port = Number(process.env.PORT ?? 3000);
if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error('Invalid PORT');
const server = createServer((request, response) => {
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.setHeader('Cache-Control', 'no-cache');
  if (!['GET', 'HEAD'].includes(request.method)) {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }
  const route = (request.url ?? '/').split('?')[0];
  const asset = route === '/health'
    ? { body: Buffer.from('{"status":"ok"}'), type: 'application/json; charset=utf-8' }
    : loaded.get(route);
  if (!asset) { response.writeHead(404).end(); return; }
  response.writeHead(200, { 'Content-Type': asset.type, 'Content-Length': asset.body.length });
  response.end(request.method === 'HEAD' ? undefined : asset.body);
});
server.listen(port, '0.0.0.0', () => console.log(`PitchingLab listening on ${server.address().port}`));
for (const signal of ['SIGTERM', 'SIGINT']) process.once(signal, () => {
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 8000).unref();
});
