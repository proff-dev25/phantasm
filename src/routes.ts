import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/** Parse routes from a text file (one URL or path per line; # comments). */
export function loadRoutesFile(path: string): string[] {
  const abs = resolve(path);
  if (!existsSync(abs)) throw new Error(`Routes file not found: ${abs}`);
  return parseRoutesText(readFileSync(abs, 'utf8'));
}

export function parseRoutesText(text: string): string[] {
  const out: string[] = [];
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    out.push(trimmed);
  }
  return out;
}

/** Join base origin with relative paths; leave absolute URLs alone. */
export function resolveRouteUrls(baseUrl: string | undefined, routes: string[]): string[] {
  const urls: string[] = [];
  for (const r of routes) {
    if (/^https?:\/\//i.test(r)) {
      urls.push(r);
      continue;
    }
    if (!baseUrl) {
      throw new Error(`Relative route "${r}" needs a base URL (e.g. http://127.0.0.1:3000).`);
    }
    const base = baseUrl.replace(/\/$/, '');
    const path = r.startsWith('/') ? r : `/${r}`;
    urls.push(`${base}${path}`);
  }
  return [...new Set(urls)];
}
