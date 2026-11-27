import { createServer } from 'node:http';
import { parse } from 'node:url';
import { readFile, stat } from 'node:fs/promises';
import * as path from 'node:path';

const PORT = parseInt(process.env.PORT || '4173', 10);
const PUBLIC_DIR = process.cwd();

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

async function serve(req, res) {
  try {
    const parsedUrl = parse(req.url, true);
    let pathname = decodeURIComponent(parsedUrl.pathname);
    
    // Normalize path
    if (pathname === '/') pathname = '/index.html';

    const resolved = path.resolve(PUBLIC_DIR, '.' + pathname);

    // Safety: keep within PUBLIC_DIR
    if (!resolved.startsWith(PUBLIC_DIR + path.sep) && resolved !== PUBLIC_DIR) {
      res.writeHead(403);
      return res.end('Forbidden');
    }

    try {
      const fileStat = await stat(resolved);
      let targetPath = resolved;
      if (fileStat.isDirectory()) {
        targetPath = path.join(resolved, 'index.html');
      }

      const contents = await readFile(targetPath);
      const ext = path.extname(targetPath).toLowerCase();
      const mime = MIME_TYPES[ext] || 'application/octet-stream';

      res.writeHead(200, {
        'Content-Type': mime,
        'Cache-Control': 'no-cache',
      });
      res.end(contents);
    } catch {
      // Fallback to index.html for SPA
      if (!path.extname(pathname) || pathname.endsWith('.html')) {
        const indexHtml = await readFile(path.join(PUBLIC_DIR, 'index.html'));
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        return res.end(indexHtml);
      }
      res.writeHead(404);
      res.end(`Not found: ${pathname}`);
    }
  } catch (err) {
    console.error('Server error:', err);
    res.writeHead(500);
    res.end(`Server error: ${err.message}`);
  }
}

createServer(serve).listen(PORT, () => {
  console.log(`Finora dev server running at http://localhost:${PORT}/`);
});
