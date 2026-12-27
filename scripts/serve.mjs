// Serves site/ the way GitHub Pages does: under the repo name, with 404.html for misses.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../site', import.meta.url));
const BASE = '/t0mbst0n3-t0wn/';
const PORT = Number(process.env.PORT ?? 4173);
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };

const locate = async (url) => {
  const path = decodeURIComponent(new URL(url, 'http://localhost').pathname);
  if (!path.startsWith(BASE)) return null;
  let file = normalize(join(ROOT, path.slice(BASE.length)));
  if (file !== ROOT && !file.startsWith(ROOT + sep)) return null;
  const info = await stat(file).catch(() => null);
  if (info?.isDirectory()) file = join(file, 'index.html');
  return readFile(file).then((body) => ({ body, type: TYPES[extname(file)] ?? 'application/octet-stream' })).catch(() => null);
};

createServer(async (req, res) => {
  try {
    const hit = await locate(req.url ?? '/');
    if (hit) { res.writeHead(200, { 'content-type': hit.type }).end(hit.body); return; }
    res.writeHead(404, { 'content-type': TYPES['.html'] }).end(await readFile(join(ROOT, '404.html')));
  } catch (error) {
    console.error(error);
    res.writeHead(400).end('Bad request');
  }
}).listen(PORT, () => console.log(`http://localhost:${PORT}${BASE}`));
