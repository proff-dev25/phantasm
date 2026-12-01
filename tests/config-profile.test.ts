import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadSettings } from '../src/config.js';

describe('loadSettings profile', () => {
  it('reads profile from .phantasm.toml', () => {
    const dir = mkdtempSync(join(tmpdir(), 'phantasm-cfg-'));
    writeFileSync(join(dir, '.phantasm.toml'), 'profile = "shell"\ninclude_shadow = false\n');
    const s = loadSettings(dir);
    expect(s.profile).toBe('shell');
    expect(s.includeShadow).toBe(false);
  });
});
