import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { auditUrl } from '../src/audit.js';
import { startFixtureServer } from '../src/fixture-server.js';

describe('auditUrl integration', () => {
  let url = '';
  let close: (() => Promise<void>) | null = null;
  let outDir = '';

  beforeAll(async () => {
    const fixture = await startFixtureServer({ port: 4178 });
    url = fixture.url;
    close = fixture.close;
    outDir = mkdtempSync(join(tmpdir(), 'phantasm-'));
  });

  afterAll(async () => {
    if (close) await close();
    if (outDir) rmSync(outDir, { recursive: true, force: true });
  });

  it('flags intentional mismatches on /', async () => {
    const report = await auditUrl({
      url: `${url}/`,
      outDir,
      settleMs: 300,
      overlay: false,
    });
    expect(report.ok).toBe(false);
    expect(report.summary.mismatches).toBeGreaterThan(0);
    expect(report.mismatches.some((m) => m.kind === 'text')).toBe(true);
    expect(report.artifacts?.json).toBeTruthy();
  }, 60_000);

  it('passes the clean fixture', async () => {
    const report = await auditUrl({
      url: `${url}/clean`,
      outDir,
      settleMs: 200,
      profile: 'react',
    });
    expect(report.ok).toBe(true);
    expect(report.summary.mismatches).toBe(0);
  }, 60_000);

  it('detects shadow DOM drift on /shadow', async () => {
    const report = await auditUrl({
      url: `${url}/shadow`,
      outDir,
      settleMs: 400,
      profile: 'react',
      includeShadow: true,
    });
    expect(report.summary.shadowRoots).toBeGreaterThan(0);
    expect(
      report.mismatches.some(
        (m) => m.kind === 'shadow' || m.kind === 'text' || /shadow/i.test(m.path),
      ),
    ).toBe(true);
  }, 60_000);
});

