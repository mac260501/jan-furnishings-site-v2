// Static server for dist/ that serves /page from page.html, as Netlify does. Test tool only.
import { createServer } from 'node:http'; import { readFile, stat } from 'node:fs/promises'; import { join, extname } from 'node:path';
const root = process.argv[2], port = +process.argv[3];
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.avif': 'image/avif', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json', '.pdf': 'application/pdf' };
createServer(async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index';
  for (const f of [p, p + '.html']) { try { const full = join(root, f); if ((await stat(full)).isFile()) { res.writeHead(200, { 'content-type': types[extname(full)] || 'application/octet-stream' }); res.end(await readFile(full)); return; } } catch {} }
  res.writeHead(404, { 'content-type': 'text/html' }); res.end(await readFile(join(root, '404.html')).catch(() => 'not found'));
}).listen(port, '127.0.0.1');
