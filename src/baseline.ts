import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import type { DomMismatch } from './types.js';

export interface BaselineFile {
  version: 1;
  generatedAt: string;
  url?: string;
  entries: string[];
}

/** Stable fingerprint for allowlisting known mismatches across runs. */
export function mismatchFingerprint(m: DomMismatch): string {
  const attr = m.attr || '';
  const msg = (m.message || '').replace(/\s+/g, ' ').slice(0, 120);
  return `${m.kind}|${m.path}|${attr}|${msg}`;
}

export function loadBaseline(path: string): BaselineFile | null {
  const abs = resolve(path);
  if (!existsSync(abs)) return null;
  try {
    const raw = JSON.parse(readFileSync(abs, 'utf8')) as BaselineFile;
    if (!raw || raw.version !== 1 || !Array.isArray(raw.entries)) return null;
    return raw;
  } catch {
    return null;
  }
}

export function saveBaseline(
  path: string,
  mismatches: DomMismatch[],
  meta?: { url?: string },
): string {
  const abs = resolve(path);
  mkdirSync(dirname(abs), { recursive: true });
  const entries = [...new Set(mismatches.map(mismatchFingerprint))].sort();
  const body: BaselineFile = {
    version: 1,
    generatedAt: new Date().toISOString(),
    url: meta?.url,
    entries,
  };
  writeFileSync(abs, JSON.stringify(body, null, 2), 'utf8');
  return abs;
}

export function applyBaseline(
  mismatches: DomMismatch[],
  baseline: BaselineFile | null,
): { active: DomMismatch[]; baselined: DomMismatch[] } {
  if (!baseline?.entries?.length) {
    return { active: mismatches, baselined: [] };
  }
  const set = new Set(baseline.entries);
  const active: DomMismatch[] = [];
  const baselined: DomMismatch[] = [];
  for (const m of mismatches) {
    if (set.has(mismatchFingerprint(m))) {
      baselined.push({
        ...m,
        category: 'noise',
        severity: 'low',
        suggestion: (m.suggestion || '') + ' (allowlisted in baseline)',
      });
    } else {
      active.push(m);
    }
  }
  return { active, baselined };
}
