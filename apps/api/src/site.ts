// Serves the built website (apps/site/dist) from the same server as the API:
//   /            landing page      /privacy etc.  legal pages (folder/index.html)
//   /app/*       the web app; unknown paths fall back to /app/index.html so deep links and reloads work
import type { Hono } from 'hono';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml; charset=utf-8', '.webmanifest': 'application/manifest+json', '.map': 'application/json',
};

async function fileAt(path: string): Promise<string | null> {
  try { const s = await stat(path); if (s.isFile()) return path; if (s.isDirectory()) return fileAt(join(path, 'index.html')); } catch { /* missing */ }
  return null;
}

export function mountSite(app: Hono, dir: string) {
  const root = resolve(dir);
  app.get('*', async (c) => {
    const urlPath = decodeURIComponent(new URL(c.req.url).pathname);
    if (urlPath.startsWith('/api/') || urlPath.includes('\0')) return c.json({ error: 'not_found' }, 404);
    const target = resolve(root, '.' + normalize('/' + urlPath));
    if (target !== root && !target.startsWith(root + sep)) return c.text('Not found', 404);
    let file = await fileAt(target);
    let status = 200;
    if (!file && (urlPath === '/app' || urlPath.startsWith('/app/'))) file = await fileAt(join(root, 'app', 'index.html'));
    if (!file) { file = await fileAt(join(root, '404.html')) ?? join(root, 'index.html'); status = 404; }
    const ext = extname(file).toLowerCase();
    // hashed bundles can be cached for a year; pages always revalidate
    const immutable = /\/_expo\/static\/|\/assets\/fonts\//.test(file);
    const body = await readFile(file);
    return c.body(body, status as 200, {
      'content-type': TYPES[ext] ?? 'application/octet-stream',
      'cache-control': ext === '.html' ? 'no-cache' : immutable ? 'public, max-age=31536000, immutable' : 'public, max-age=3600',
      ...(ext === '.html' && urlPath.startsWith('/app') ? { 'x-robots-tag': 'noindex' } : {}),
    });
  });
}
