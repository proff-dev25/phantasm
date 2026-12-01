import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { auditMany, auditUrl } from './audit.js';
import {
  cancelAuthSession,
  finishAuthSession,
  getAuthSession,
  startAuthSession,
} from './auth.js';
import { scanHydrationHazards } from './hazards.js';
import { parseProfile } from './profiles.js';
import { parseRoutesText, resolveRouteUrls } from './routes.js';
import type { AuditProfile } from './types.js';

const DEFAULT_BASELINE = () => resolve(process.cwd(), 'phantasm-baseline.json');

/** UI can omit the path; we always store baseline next to where the API was started. */
function resolveBaselinePath(
  explicit: string | undefined,
  useBaseline: boolean | undefined,
  updateBaseline: boolean | undefined,
): string | undefined {
  if (explicit?.trim()) return resolve(explicit.trim());
  if (useBaseline || updateBaseline) return DEFAULT_BASELINE();
  return undefined;
}

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.pdf': 'application/pdf',
  '.woff2': 'font/woff2',
};

function uiDist(): string | null {
  const here = fileURLToPath(new URL('.', import.meta.url));
  const candidates = [resolve(here, '../ui/dist'), resolve(here, '../../ui/dist')];
  for (const c of candidates) {
    if (existsSync(join(c, 'index.html'))) return c;
  }
  return null;
}

async function readJson(req: import('node:http').IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  if (!chunks.length) return {};
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

function sendJson(res: import('node:http').ServerResponse, status: number, body: unknown) {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
  });
  res.end(JSON.stringify(body));
}

export async function startUiServer(options: {
  port: number;
  openBrowser?: boolean;
}): Promise<void> {
  const dist = uiDist();
  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url || '/', `http://127.0.0.1`);
      if (req.method === 'OPTIONS') {
        sendJson(res, 204, {});
        return;
      }

      if (url.pathname === '/api/health') {
        sendJson(res, 200, { ok: true });
        return;
      }

      if (url.pathname === '/api/auth' && req.method === 'GET') {
        sendJson(res, 200, { session: getAuthSession() });
        return;
      }

      if (url.pathname === '/api/auth/start' && req.method === 'POST') {
        const body = (await readJson(req)) as { url?: string; outPath?: string };
        if (!body.url || !/^https?:\/\//i.test(body.url)) {
          sendJson(res, 400, {
            error: 'Provide an absolute login URL (http:// or https://).',
          });
          return;
        }
        try {
          const session = await startAuthSession({
            url: body.url,
            outPath: body.outPath?.trim() || resolve(process.cwd(), 'phantasm-auth.json'),
          });
          sendJson(res, 200, {
            session,
            message:
              'Headed browser opened. Log in there, then click “Save session” in the UI.',
          });
        } catch (err) {
          sendJson(res, 500, { error: err instanceof Error ? err.message : String(err) });
        }
        return;
      }

      if (url.pathname === '/api/auth/finish' && req.method === 'POST') {
        const body = (await readJson(req)) as { sessionId?: string };
        try {
          const result = await finishAuthSession(body.sessionId);
          sendJson(res, 200, {
            path: result.path,
            message: `Saved storage state → ${result.path}`,
          });
        } catch (err) {
          sendJson(res, 500, { error: err instanceof Error ? err.message : String(err) });
        }
        return;
      }

      if (url.pathname === '/api/auth/cancel' && req.method === 'POST') {
        const body = (await readJson(req)) as { sessionId?: string };
        try {
          await cancelAuthSession(body.sessionId);
          sendJson(res, 200, { ok: true });
        } catch (err) {
          sendJson(res, 500, { error: err instanceof Error ? err.message : String(err) });
        }
        return;
      }

      if (url.pathname === '/api/scan-src' && req.method === 'POST') {
        const body = (await readJson(req)) as { path?: string };
        if (!body.path) {
          sendJson(res, 400, { error: 'Provide an absolute project path.' });
          return;
        }
        try {
          const hazards = scanHydrationHazards(body.path);
          sendJson(res, 200, { hazards, root: resolve(body.path) });
        } catch (err) {
          sendJson(res, 500, { error: err instanceof Error ? err.message : String(err) });
        }
        return;
      }

      if (url.pathname === '/api/audit' && req.method === 'POST') {
        const body = (await readJson(req)) as {
          url?: string;
          settleMs?: number;
          overlay?: boolean;
          outDir?: string;
          profile?: AuditProfile;
          includeShadow?: boolean;
          projectPath?: string;
          storageState?: string;
          cookie?: string;
          headers?: Record<string, string>;
          baselinePath?: string;
          updateBaseline?: boolean;
          useBaseline?: boolean;
        };
        if (!body.url || !/^https?:\/\//i.test(body.url)) {
          sendJson(res, 400, { error: 'Provide an absolute http(s) URL.' });
          return;
        }
        try {
          const report = await auditUrl({
            url: body.url,
            settleMs: body.settleMs,
            overlay: body.overlay,
            outDir: body.outDir || resolve(process.cwd()),
            headless: true,
            profile: parseProfile(body.profile),
            includeShadow: body.includeShadow !== false,
            projectPath: body.projectPath ? resolve(body.projectPath) : undefined,
            storageState: body.storageState?.trim() || undefined,
            cookie: body.cookie?.trim() || undefined,
            headers: body.headers,
            baselinePath: resolveBaselinePath(
              body.baselinePath,
              body.useBaseline,
              body.updateBaseline,
            ),
            useBaseline: Boolean(body.useBaseline),
            updateBaseline: Boolean(body.updateBaseline),
          });
          sendJson(res, 200, { report });
        } catch (err) {
          sendJson(res, 500, { error: err instanceof Error ? err.message : String(err) });
        }
        return;
      }

      if (url.pathname === '/api/routes' && req.method === 'POST') {
        const body = (await readJson(req)) as {
          baseUrl?: string;
          routesText?: string;
          settleMs?: number;
          overlay?: boolean;
          outDir?: string;
          profile?: AuditProfile;
          includeShadow?: boolean;
          projectPath?: string;
          storageState?: string;
          cookie?: string;
          baselinePath?: string;
          updateBaseline?: boolean;
          useBaseline?: boolean;
        };
        const routes = parseRoutesText(body.routesText || '');
        if (!routes.length) {
          sendJson(res, 400, {
            error: 'Provide routesText with one path or URL per line (e.g. /\\n/clients).',
          });
          return;
        }
        try {
          const urls = resolveRouteUrls(body.baseUrl?.trim() || undefined, routes);
          const multi = await auditMany(urls, {
            settleMs: body.settleMs,
            overlay: body.overlay,
            outDir: body.outDir || resolve(process.cwd()),
            headless: true,
            profile: parseProfile(body.profile),
            includeShadow: body.includeShadow !== false,
            projectPath: body.projectPath ? resolve(body.projectPath) : undefined,
            storageState: body.storageState?.trim() || undefined,
            cookie: body.cookie?.trim() || undefined,
            baselinePath: resolveBaselinePath(
              body.baselinePath,
              body.useBaseline,
              body.updateBaseline,
            ),
            useBaseline: Boolean(body.useBaseline),
            updateBaseline: Boolean(body.updateBaseline),
          });
          sendJson(res, 200, { multi, report: multi.reports[0] ?? null });
        } catch (err) {
          sendJson(res, 500, { error: err instanceof Error ? err.message : String(err) });
        }
        return;
      }

      if (!dist) {
        sendJson(res, 503, {
          error: 'UI not built. Run: npm run ui:install && npm run ui:build',
          hint: 'Or use npm run ui:dev during development.',
        });
        return;
      }

      let pathname = decodeURIComponent(url.pathname);
      if (pathname === '/') pathname = '/index.html';
      let filePath = join(dist, pathname.replace(/^\/+/, ''));
      if (!filePath.startsWith(dist) || !existsSync(filePath) || statSync(filePath).isDirectory()) {
        filePath = join(dist, 'index.html');
      }
      const body = readFileSync(filePath);
      res.writeHead(200, { 'Content-Type': MIME[extname(filePath)] || 'application/octet-stream' });
      res.end(body);
    } catch (err) {
      sendJson(res, 500, { error: err instanceof Error ? err.message : String(err) });
    }
  });

  await new Promise<void>((resolvePromise, reject) => {
    server.listen(options.port, '127.0.0.1', () => resolvePromise());
    server.once('error', reject);
  });

  const api = `http://127.0.0.1:${options.port}`;
  console.log(`Phantasm UI  ${api}`);
  console.log(`API          POST ${api}/api/audit`);
  if (!dist) console.log('UI assets    missing — run npm run ui:dev for Vite + API');
  console.log('Stop with Ctrl+C');

  if (options.openBrowser) {
    const { exec } = await import('node:child_process');
    const openUrl = dist ? api : 'http://127.0.0.1:5190';
    const cmd =
      process.platform === 'darwin'
        ? `open "${openUrl}"`
        : process.platform === 'win32'
          ? `start "" "${openUrl}"`
          : `xdg-open "${openUrl}"`;
    exec(cmd);
  }
}
