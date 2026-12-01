import { createInterface } from 'node:readline';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { chromium, type Browser, type BrowserContext, type Page } from 'playwright';

function waitForEnter(prompt: string): Promise<void> {
  const rl = createInterface({ input: process.stdin, output: process.stderr });
  return new Promise((resolvePromise) => {
    rl.question(prompt, () => {
      rl.close();
      resolvePromise();
    });
  });
}

export interface LiveAuthSession {
  id: string;
  url: string;
  outPath: string;
  startedAt: string;
  pageUrl?: string;
}

type InternalSession = {
  id: string;
  url: string;
  outPath: string;
  startedAt: string;
  browser: Browser;
  context: BrowserContext;
  page: Page;
};

const sessions = new Map<string, InternalSession>();

function publicSession(s: InternalSession): LiveAuthSession {
  return {
    id: s.id,
    url: s.url,
    outPath: s.outPath,
    startedAt: s.startedAt,
    pageUrl: s.page.url(),
  };
}

async function closeSession(id: string): Promise<void> {
  const s = sessions.get(id);
  if (!s) return;
  sessions.delete(id);
  try {
    await s.browser.close();
  } catch {
    /* already closed */
  }
}

/** Open headed Chromium; caller saves later via finishAuthSession (UI) or Enter (CLI). */
export async function startAuthSession(options: {
  url: string;
  outPath?: string;
}): Promise<LiveAuthSession> {
  if (!/^https?:\/\//i.test(options.url)) {
    throw new Error('URL must be absolute (http:// or https://).');
  }
  if (sessions.size > 0) {
    throw new Error(
      'An auth browser is already open. Click “Save session” or “Cancel login”, then try again.',
    );
  }

  const outPath = resolve(options.outPath || './phantasm-auth.json');
  mkdirSync(dirname(outPath), { recursive: true });

  const browser = await chromium.launch({ headless: false });
  try {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto(options.url, { waitUntil: 'domcontentloaded' });

    const id = `auth-${Date.now()}`;
    const session: InternalSession = {
      id,
      url: options.url,
      outPath,
      startedAt: new Date().toISOString(),
      browser,
      context,
      page,
    };
    sessions.set(id, session);
    return publicSession(session);
  } catch (err) {
    await browser.close().catch(() => undefined);
    throw err;
  }
}

export function getAuthSession(): LiveAuthSession | null {
  const first = sessions.values().next().value as InternalSession | undefined;
  return first ? publicSession(first) : null;
}

export async function finishAuthSession(sessionId?: string): Promise<{ path: string }> {
  const s =
    (sessionId ? sessions.get(sessionId) : undefined) ??
    (sessions.values().next().value as InternalSession | undefined);
  if (!s) throw new Error('No open auth session. Click “Open login browser” first.');

  await s.context.storageState({ path: s.outPath });
  const path = s.outPath;
  await closeSession(s.id);
  return { path };
}

export async function cancelAuthSession(sessionId?: string): Promise<void> {
  const s =
    (sessionId ? sessions.get(sessionId) : undefined) ??
    (sessions.values().next().value as InternalSession | undefined);
  if (!s) return;
  await closeSession(s.id);
}

/**
 * CLI: open headed browser, wait for Enter, save storageState.
 */
export async function captureAuthStorage(options: {
  url: string;
  outPath: string;
}): Promise<string> {
  const session = await startAuthSession(options);

  console.error('');
  console.error('Phantasm auth — headed browser opened.');
  console.error(`  Start URL: ${session.url}`);
  console.error('  1. Log in with your real account in that window.');
  console.error('  2. Wait until you see the app (not the login form).');
  console.error('  3. Come back here and press Enter to save the session.');
  console.error('');

  try {
    await waitForEnter('Press Enter after you are logged in… ');
    const { path } = await finishAuthSession(session.id);
    console.error(`Saved storage state → ${path}`);
    console.error('Reuse it:');
    console.error(`  phantasm audit '<protected-url>' --storage-state ${path} --overlay`);
    return path;
  } catch (err) {
    await cancelAuthSession(session.id);
    throw err;
  }
}
