import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  applyBaseline,
  loadBaseline,
  mismatchFingerprint,
  saveBaseline,
} from '../src/baseline.js';
import type { DomMismatch } from '../src/types.js';

const sample: DomMismatch = {
  kind: 'attr',
  path: 'body > div:nth(0)',
  message: 'Attribute "class" differs',
  attr: 'class',
  server: 'a',
  client: 'b',
};

describe('baseline', () => {
  it('fingerprints stably', () => {
    expect(mismatchFingerprint(sample)).toContain('attr|body > div:nth(0)|class|');
  });

  it('saves, loads, and filters allowlisted mismatches', () => {
    const dir = mkdtempSync(join(tmpdir(), 'phantasm-bl-'));
    const path = join(dir, 'baseline.json');
    saveBaseline(path, [sample], { url: 'http://example.test/' });
    const loaded = loadBaseline(path);
    expect(loaded?.entries).toHaveLength(1);
    expect(JSON.parse(readFileSync(path, 'utf8')).version).toBe(1);

    const { active, baselined } = applyBaseline(
      [sample, { ...sample, path: 'body > main', message: 'new' }],
      loaded,
    );
    expect(baselined).toHaveLength(1);
    expect(active).toHaveLength(1);
    expect(active[0]?.path).toBe('body > main');
  });
});
