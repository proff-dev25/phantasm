import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseProfile } from './profiles.js';
import type { PhantasmSettings } from './types.js';

const DEFAULTS: PhantasmSettings = {
  settleMs: 750,
  timeoutMs: 30_000,
  ignoreAttrs: [
    'style',
    'data-reactroot',
    'data-reactid',
    'data-react-helmet',
    'cz-shortcut-listen',
  ],
  ignoreSelectors: ['script', 'style', 'noscript', 'link', 'meta'],
  outDir: '.',
  profile: 'next',
  includeShadow: true,
  headers: {},
};

function parseSimpleToml(raw: string): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  let listKey: string | null = null;
  const list: unknown[] = [];

  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;

    if (listKey && trimmed.startsWith('-')) {
      list.push(trimmed.slice(1).trim().replace(/^["']|["']$/g, ''));
      continue;
    }
    if (listKey) {
      out[listKey] = [...list];
      list.length = 0;
      listKey = null;
    }

    const m = /^([A-Za-z0-9_]+)\s*=\s*(.*)$/.exec(trimmed);
    if (!m) continue;
    const key = m[1]!;
    let value = m[2]!.trim();
    if (value === '') {
      listKey = key;
      continue;
    }
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      out[key] = value.slice(1, -1);
      continue;
    }
    if (value === 'true' || value === 'false') {
      out[key] = value === 'true';
      continue;
    }
    if (/^\d+$/.test(value)) {
      out[key] = Number(value);
      continue;
    }
    out[key] = value;
  }
  if (listKey) out[listKey] = [...list];
  return out;
}

export function loadSettings(cwd = process.cwd()): PhantasmSettings {
  const settings: PhantasmSettings = {
    ...DEFAULTS,
    ignoreAttrs: [...DEFAULTS.ignoreAttrs],
    ignoreSelectors: [...DEFAULTS.ignoreSelectors],
    headers: { ...DEFAULTS.headers },
  };

  const path = join(cwd, '.phantasm.toml');
  if (!existsSync(path)) return settings;

  const data = parseSimpleToml(readFileSync(path, 'utf8'));
  if (typeof data.settle_ms === 'number') settings.settleMs = data.settle_ms;
  if (typeof data.timeout_ms === 'number') settings.timeoutMs = data.timeout_ms;
  if (typeof data.out_dir === 'string') settings.outDir = data.out_dir;
  if (Array.isArray(data.ignore_attrs)) settings.ignoreAttrs = data.ignore_attrs.map(String);
  if (Array.isArray(data.ignore_selectors)) {
    settings.ignoreSelectors = data.ignore_selectors.map(String);
  }
  if (typeof data.profile === 'string') {
    settings.profile = parseProfile(data.profile);
  }
  if (typeof data.include_shadow === 'boolean') settings.includeShadow = data.include_shadow;
  if (typeof data.storage_state === 'string' && data.storage_state.trim()) {
    settings.storageState = data.storage_state.trim();
  }
  if (typeof data.cookie === 'string' && data.cookie.trim()) {
    settings.cookie = data.cookie.trim();
  }
  if (typeof data.baseline === 'string' && data.baseline.trim()) {
    settings.baselinePath = data.baseline.trim();
  }
  if (Array.isArray(data.routes)) settings.routes = data.routes.map(String);
  for (const [key, value] of Object.entries(data)) {
    if (!key.startsWith('header_') || typeof value !== 'string') continue;
    const name = key.slice('header_'.length).replace(/_/g, '-');
    if (name) settings.headers[name] = value;
  }
  return settings;
}
