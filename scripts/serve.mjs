import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.pdf': 'application/pdf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.zip': 'application/zip',
};

const info = (file) => stat(file).catch(() => undefined);

export function previewServer({ directory = resolve('out'), basePath = '' } = {}) {
  return createServer(async (request, response) => {
    function fail(status, message) {
      response.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' });
      response.end(message);
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') return fail(405, 'Method not allowed');

    let url, pathname;
    try {
      url = new URL(request.url, 'http://localhost');
      pathname = decodeURIComponent(url.pathname);
    } catch { return fail(400, 'Invalid URL'); }

    let file;
    if (!pathname.includes('\\') && !pathname.includes('\0') && (pathname === basePath || pathname.startsWith(basePath + '/'))) {
      const local = pathname.slice(basePath.length);
      const path = resolve(directory, '.' + (local || '/'));
      const within = relative(directory, path);
      if (within !== '..' && !within.startsWith('..' + sep) && !isAbsolute(within)) {
        const match = await info(path);
        if (match?.isDirectory()) {
          if (!url.pathname.endsWith('/')) {
            response.writeHead(301, { Location: url.pathname + '/' + url.search });
            response.end();
            return;
          }
          file = join(path, 'index.html');
        } else if (match?.isFile()) file = path;
      }
    }

    let status = 200;
    let entry = file && await info(file);
    if (!entry?.isFile()) {
      status = 404;
      file = join(directory, '404.html');
      entry = await info(file);
    }
    if (!entry?.isFile()) return fail(404, 'Not found');

    response.writeHead(status, {
      'Content-Type': types[extname(file)] ?? 'application/octet-stream',
      'Content-Length': entry.size,
      'X-Content-Type-Options': 'nosniff',
    });
    if (request.method === 'HEAD') response.end();
    else createReadStream(file).on('error', () => response.destroy()).pipe(response);
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '';
  const port = Number(process.env.PORT || '3000');
  if (!(await info(resolve('out', 'index.html')))?.isFile()) {
    console.error('请先运行 npm run build 生成 out/。');
    process.exitCode = 1;
  } else {
    previewServer({ basePath }).listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port + basePath + '/'));
  }
}
