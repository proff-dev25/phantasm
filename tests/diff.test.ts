import { describe, expect, it } from 'vitest';
import { diffTrees } from '../src/diff.js';
import { serializeHtml } from '../src/serialize.js';

describe('diffTrees', () => {
  it('detects text mismatches', () => {
    const a = serializeHtml('<body><p id="g">Hello from SSR</p></body>');
    const b = serializeHtml('<body><p id="g">Hello from client</p></body>');
    const mismatches = diffTrees(a, b);
    expect(mismatches.some((m) => m.kind === 'text')).toBe(true);
  });

  it('detects extra client nodes', () => {
    const a = serializeHtml('<body><ul><li>a</li></ul></body>');
    const b = serializeHtml('<body><ul><li>a</li><li>b</li></ul></body>');
    const mismatches = diffTrees(a, b);
    expect(mismatches.some((m) => m.kind === 'extra-in-client')).toBe(true);
  });

  it('detects attribute drift', () => {
    const a = serializeHtml('<body><span class="badge">server</span></body>');
    const b = serializeHtml('<body><span class="badge hot">server</span></body>');
    const mismatches = diffTrees(a, b);
    expect(mismatches.some((m) => m.kind === 'attr' && m.attr === 'class')).toBe(true);
  });

  it('passes identical trees', () => {
    const html = '<body><div id="app"><p>Stable</p></div></body>';
    expect(diffTrees(serializeHtml(html), serializeHtml(html))).toEqual([]);
  });
});
