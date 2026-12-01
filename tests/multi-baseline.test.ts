import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { auditMany } from '../src/audit.js';
import { loadBaseline } from '../src/baseline.js';
import { startFixtureServer } from '../src/fixture-server.js';

describe('auditMany baseline update', () => {
  let base = '';
  let close: (() => Promise<void>) | null = null;
  let outDir = '';

  beforeAll(async () => {
    const fixture = await startFixtureServer({ port: 4181 });
    base = fixture.url;
    close = fixture.close;
    outDir = mkdtempSync(join(tmpdir(), 'phantasm-multi-bl-'));
  });

  afterAll(async () => {
    if (close) await close();
  });

  it('unions fingerprints across routes instead of last-route overwrite', async () => {
    const baselinePath = join(outDir, 'baseline.json');
    const multi = await auditMany([`${base}/`, `${base}/shadow`], {
      outDir,
      settleMs: 300,
      profile: 'react',
      includeShadow: true,
      baselinePath,
      updateBaseline: true,
    });
    expect(multi.reports).toHaveLength(2);
    const loaded = loadBaseline(baselinePath);
    expect(loaded).toBeTruthy();
    expect(loaded!.entries.length).toBeGreaterThan(1);
    const blob = loaded!.entries.join('\n');
    expect(blob).toMatch(/text|attr|extra-in-client/);
    expect(blob).toMatch(/shadow/);
    const raw = JSON.parse(readFileSync(baselinePath, 'utf8')) as { entries: string[] };
    expect(raw.entries.length).toBe(loaded!.entries.length);
    expect(multi.reports.every((r) => r.artifacts?.baseline === baselinePath)).toBe(true);
  }, 90_000);
});
