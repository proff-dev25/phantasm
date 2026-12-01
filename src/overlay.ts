import type { DomMismatch } from './types.js';

/**
 * Injects outlines on elements that best match mismatch paths.
 * Source-map / React fiber mapping is intentionally out of MVP scope.
 */
export function buildOverlayScript(mismatches: DomMismatch[]): string {
  const paths = mismatches
    .filter((m) => m.kind !== 'extra-in-client')
    .map((m) => m.path)
    .slice(0, 200);

  return `(() => {
    const PATHS = ${JSON.stringify(paths)};
    const STYLE_ID = 'phantasm-overlay-style';
    if (!document.getElementById(STYLE_ID)) {
      const s = document.createElement('style');
      s.id = STYLE_ID;
      s.textContent = \`
        .phantasm-hit {
          outline: 2px solid #e07070 !important;
          outline-offset: 2px !important;
          background: rgba(224,112,112,.12) !important;
        }
        #phantasm-banner {
          position: fixed; z-index: 2147483646; left: 12px; bottom: 12px;
          max-width: min(420px, 92vw); padding: 10px 12px; border-radius: 8px;
          background: #171e1b; color: #f7faf8; border: 1px solid #2c3a33;
          font: 13px/1.4 ui-sans-serif, system-ui, sans-serif;
          box-shadow: 0 8px 24px rgba(0,0,0,.35);
        }
        #phantasm-banner strong { color: #e07070; }
      \`;
      document.head.appendChild(s);
    }
    const resolve = (path) => {
      // path like: body > div#app > p:nth(0)
      const parts = path.split('>').map((p) => p.trim()).filter(Boolean);
      let ctx = document;
      for (const part of parts) {
        if (part === 'body') { ctx = document.body; continue; }
        if (part === '#text') return null;
        const idMatch = /^([a-z0-9-]+)#(.+)$/i.exec(part);
        if (idMatch) {
          const el = document.getElementById(idMatch[2]);
          if (!el) return null;
          ctx = el;
          continue;
        }
        const testMatch = /^([a-z0-9-]+)\\[data-testid="([^"]+)"\\]$/i.exec(part);
        if (testMatch) {
          const el = document.querySelector('[data-testid="' + testMatch[2] + '"]');
          if (!el) return null;
          ctx = el;
          continue;
        }
        const nth = /^([a-z0-9-]+):nth\\((\\d+)\\)$/i.exec(part);
        if (nth) {
          const tag = nth[1].toLowerCase();
          const index = Number(nth[2]);
          const kids = Array.from(ctx.children || []).filter((c) => c.tagName.toLowerCase() === tag);
          const el = kids[index];
          if (!el) return null;
          ctx = el;
          continue;
        }
        const plain = /^([a-z0-9-]+)$/i.exec(part);
        if (plain) {
          const el = (ctx === document ? document.body : ctx).querySelector(plain[1]);
          if (!el) return null;
          ctx = el;
          continue;
        }
        return null;
      }
      return ctx === document ? null : ctx;
    };
    let hit = 0;
    for (const p of PATHS) {
      const el = resolve(p);
      if (el && el.classList) {
        el.classList.add('phantasm-hit');
        hit += 1;
      }
    }
    let banner = document.getElementById('phantasm-banner');
    if (!banner) {
      banner = document.createElement('div');
      banner.id = 'phantasm-banner';
      document.body.appendChild(banner);
    }
    banner.innerHTML = '<strong>Phantasm</strong> highlighted ' + hit + ' / ' + PATHS.length + ' mismatch path(s). Source-map mapping lands in a later release.';
  })()`;
}
