import { createServer, type Server } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};

export function fixtureRoot(): string {
  const here = fileURLToPath(new URL('.', import.meta.url));
  // dist/ → ../fixtures ; src via tsx → ../fixtures
  const candidates = [
    resolve(here, '../fixtures/mismatch-site'),
    resolve(here, '../../fixtures/mismatch-site'),
  ];
  for (const c of candidates) {
    if (existsSync(join(c, 'index.html'))) return c;
  }
  throw new Error('fixtures/mismatch-site not found');
}

export function startFixtureServer(options?: {
  port?: number;
  root?: string;
}): Promise<{ server: Server; url: string; port: number; close: () => Promise<void> }> {
  const root = options?.root ?? fixtureRoot();
  const preferred = options?.port ?? 4177;

  return new Promise((resolvePromise, reject) => {
    const server = createServer((req, res) => {
      try {
        let pathname = decodeURIComponent((req.url || '/').split('?')[0] || '/');
        if (pathname === '/') pathname = '/index.html';
        if (pathname === '/clean' || pathname === '/clean/') pathname = '/clean.html';
        if (pathname === '/shadow' || pathname === '/shadow/') pathname = '/shadow.html';

        const filePath = join(root, pathname.replace(/^\/+/, ''));
        if (!filePath.startsWith(root) || !existsSync(filePath)) {
          res.writeHead(404, { 'Content-Type': 'text/plain' });
          res.end('Not found');
          return;
        }
        const body = readFileSync(filePath);
        res.writeHead(200, { 'Content-Type': MIME[extname(filePath)] || 'application/octet-stream' });
        res.end(body);
      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'text/plain' });
        res.end(err instanceof Error ? err.message : String(err));
      }
    });

    const tryListen = (port: number, attemptsLeft: number) => {
      server.once('error', (err: NodeJS.ErrnoException) => {
        if (err.code === 'EADDRINUSE' && attemptsLeft > 0) {
          tryListen(port + 1, attemptsLeft - 1);
          return;
        }
        reject(err);
      });
      server.listen(port, '127.0.0.1', () => {
        const addr = server.address();
        const p = typeof addr === 'object' && addr ? addr.port : port;
        resolvePromise({
          server,
          port: p,
          url: `http://127.0.0.1:${p}`,
          close: () =>
            new Promise((res, rej) => {
              server.close((e) => (e ? rej(e) : res()));
            }),
        });
      });
    };

    tryListen(preferred, 20);
  });
}
