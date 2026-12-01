import { describe, expect, it } from 'vitest';
import { countNodes, serializeHtml } from '../src/serialize.js';

describe('serializeHtml', () => {
  it('skips script/style and collapses whitespace', () => {
    const tree = serializeHtml(`
      <html><body>
        <div id="app">
          <p>  Hello   world  </p>
          <script>evil()</script>
          <style>.x{}</style>
        </div>
      </body></html>
    `);
    expect(tree.tag).toBe('body');
    expect(countNodes(tree)).toBeGreaterThan(2);
    const json = JSON.stringify(tree);
    expect(json).toContain('Hello world');
    expect(json).not.toContain('evil');
    expect(json).not.toContain('.x{}');
  });

  it('keeps sorted class lists and data-testid', () => {
    const tree = serializeHtml(`
      <body><button class="b a" data-testid="save">Save</button></body>
    `);
    const btn = tree.children[0]!;
    expect(btn.attrs.class).toBe('a b');
    expect(btn.attrs['data-testid']).toBe('save');
    expect(btn.path).toContain('data-testid');
  });
});
