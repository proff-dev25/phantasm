import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import type { DomMismatch } from './types.js';

const SKIP = new Set([
  'node_modules',
  'dist',
  'build',
  '.git',
  '.next',
  'coverage',
  'ui',
  'fixtures',
]);

function walk(root: string, out: string[], depth = 0): void {
  if (depth > 8 || out.length > 400) return;
  let entries: string[];
  try {
    entries = readdirSync(root);
  } catch {
    return;
  }
  for (const name of entries) {
    if (name.startsWith('.') || SKIP.has(name)) continue;
    const full = join(root, name);
    let st;
    try {
      st = statSync(full);
    } catch {
      continue;
    }
    if (st.isDirectory()) walk(full, out, depth + 1);
    else if (/\.(tsx?|jsx?|vue)$/.test(name)) out.push(full);
  }
}

function tokensFromMismatch(m: DomMismatch): string[] {
  const blob = `${m.client || ''} ${m.server || ''} ${m.path}`;
  const tokens = new Set<string>();
  for (const id of blob.matchAll(/\bid=["']?([A-Za-z][\w-]{2,})/g)) {
    tokens.add(id[1]!);
  }
  for (const cls of blob.matchAll(/\b(?:class|className)=["']([^"']+)/g)) {
    for (const part of cls[1]!.split(/\s+/)) {
      if (part.length >= 5 && !part.includes('[') && !/^(flex|grid|block|hidden|text|bg|w-|h-|p-|m-|lg:|sm:)/.test(part)) {
        tokens.add(part);
      }
    }
  }
  // Stable path segments like main#main-content
  for (const seg of m.path.split('>')) {
    const id = /#([\w-]+)/.exec(seg);
    if (id) tokens.add(id[1]!);
  }
  return [...tokens].slice(0, 8);
}

/**
 * Best-effort: map a mismatch to a source file by searching distinctive ids/classes.
 * Not a full source-map; good enough for “where to look” hints in UI/CLI.
 */
export function locateMismatchSources(
  projectPath: string,
  mismatches: DomMismatch[],
): DomMismatch[] {
  const root = projectPath;
  if (!existsSync(root)) return mismatches;
  const files: string[] = [];
  walk(root, files);
  if (!files.length) return mismatches;

  return mismatches.map((m) => {
    const tokens = tokensFromMismatch(m);
    if (!tokens.length) return m;
    for (const file of files) {
      let src: string;
      try {
        src = readFileSync(file, 'utf8');
      } catch {
        continue;
      }
      for (const token of tokens) {
        const idx = src.indexOf(token);
        if (idx === -1) continue;
        const line = src.slice(0, idx).split(/\r?\n/).length;
        return {
          ...m,
          sourceHint: `${relative(root, file)}:${line}`,
          suggestion: m.suggestion
            ? `${m.suggestion} Likely source: ${relative(root, file)}:${line}`
            : `Likely source: ${relative(root, file)}:${line}`,
        };
      }
    }
    return m;
  });
}
