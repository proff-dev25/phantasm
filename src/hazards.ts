import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, relative, resolve } from 'node:path';
import type { HazardHit } from './types.js';

const RULES: Array<{
  rule: string;
  re: RegExp;
  severity: HazardHit['severity'];
  hint: string;
}> = [
  {
    rule: 'date-now',
    re: /\bDate\.now\s*\(/,
    severity: 'high',
    hint: 'Date.now() in render differs on server vs client — move to useEffect or pass a stable prop.',
  },
  {
    rule: 'new-date',
    re: /\bnew\s+Date\s*\(/,
    severity: 'medium',
    hint: 'new Date() during render often breaks hydration; format on the server once or after mount.',
  },
  {
    rule: 'math-random',
    re: /\bMath\.random\s*\(/,
    severity: 'high',
    hint: 'Math.random() produces different trees per environment.',
  },
  {
    rule: 'typeof-window',
    re: /typeof\s+window\b/,
    severity: 'high',
    hint: 'typeof window branches that change JSX cause SSR/client drift — use useEffect or dual trees carefully.',
  },
  {
    rule: 'typeof-document',
    re: /typeof\s+document\b/,
    severity: 'medium',
    hint: 'document checks in render can hide markup from SSR.',
  },
  {
    rule: 'local-storage',
    re: /\blocalStorage\b/,
    severity: 'high',
    hint: 'localStorage is client-only; do not read it while rendering SSR markup.',
  },
  {
    rule: 'session-storage',
    re: /\bsessionStorage\b/,
    severity: 'high',
    hint: 'sessionStorage is client-only during render.',
  },
  {
    rule: 'window-access',
    re: /\bwindow\.(innerWidth|innerHeight|location|navigator|matchMedia)\b/,
    severity: 'medium',
    hint: 'Browser globals in render are hydration hazards.',
  },
  {
    rule: 'toLocale',
    re: /\.toLocale(String|DateString|TimeString)\s*\(/,
    severity: 'medium',
    hint: 'Locale formatting can differ between Node and the browser — pin locale or format on one side.',
  },
];

const SKIP_DIRS = new Set([
  'node_modules',
  'dist',
  'build',
  '.next',
  'coverage',
  'vendor',
  '.git',
  'ui',
  'out',
]);

function walkSourceFiles(root: string): string[] {
  const out: string[] = [];
  const abs = resolve(root);
  if (!existsSync(abs)) return out;

  const visit = (dir: string) => {
    let entries: string[];
    try {
      entries = readdirSync(dir);
    } catch {
      return;
    }
    for (const name of entries) {
      if (SKIP_DIRS.has(name)) continue;
      const full = join(dir, name);
      let st;
      try {
        st = statSync(full);
      } catch {
        continue;
      }
      if (st.isDirectory()) {
        visit(full);
        continue;
      }
      const ext = extname(full).toLowerCase();
      if (!['.ts', '.tsx', '.js', '.jsx', '.mts', '.cts'].includes(ext)) continue;
      if (/\.(test|spec)\./i.test(name)) continue;
      out.push(full);
    }
  };
  visit(abs);
  return out.sort();
}

/** Static scan of TS/TSX/JS for classic hydration hazards. */
export function scanHydrationHazards(projectPath: string, options?: { limit?: number }): HazardHit[] {
  const root = resolve(projectPath);
  const limit = options?.limit ?? 200;
  const hits: HazardHit[] = [];

  for (const file of walkSourceFiles(root)) {
    let source: string;
    try {
      source = readFileSync(file, 'utf8');
    } catch {
      continue;
    }
    // Skip obvious non-UI modules lightly
    if (/\/(api|server|routes)\//i.test(file) && !/\.(tsx|jsx)$/i.test(file)) continue;

    // Skip the hazards rules file itself (contains pattern strings).
    if (/\/hazards\.(ts|js)$/.test(file.replace(/\\/g, '/'))) continue;

    const lines = source.split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]!;
      if (/^\s*\/\//.test(line) || /^\s*\*/.test(line)) continue;
      // Skip string-heavy rule tables / regex literals defining the patterns
      if (/\bre:\s*\//.test(line) || /\brule:\s*['"]/.test(line)) continue;
      for (const rule of RULES) {
        if (!rule.re.test(line)) continue;
        hits.push({
          file: relative(root, file).replace(/\\/g, '/'),
          line: i + 1,
          rule: rule.rule,
          snippet: line.trim().slice(0, 160),
          severity: rule.severity,
          hint: rule.hint,
        });
        if (hits.length >= limit) return hits;
      }
    }
  }
  return hits;
}
