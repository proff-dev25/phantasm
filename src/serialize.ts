import { parseHTML } from 'linkedom';
import type { DomNode } from './types.js';

const KEEP_ATTRS = new Set([
  'id',
  'class',
  'name',
  'type',
  'role',
  'href',
  'src',
  'alt',
  'title',
  'value',
  'placeholder',
  'for',
  'action',
  'method',
  'data-testid',
  'data-test',
  'aria-label',
  'aria-labelledby',
  'aria-describedby',
  'aria-hidden',
  'aria-expanded',
  'aria-checked',
  'aria-current',
  'aria-live',
  'aria-atomic',
  'slot',
]);

/** Fully skipped (noise). SVG is kept as a leaf stub instead. */
const SKIP_TAGS = new Set(['script', 'style', 'noscript', 'link', 'meta']);

/** Serialized as empty leaf — presence matters, deep path noise does not. */
const LEAF_TAGS = new Set(['svg', 'path', 'canvas', 'iframe', 'video', 'audio', 'img']);

export interface SerializeOptions {
  ignoreAttrs?: string[];
  ignoreSelectors?: string[];
  includeShadow?: boolean;
}

function collapseText(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim();
}

function shouldKeepAttr(name: string, ignore: Set<string>): boolean {
  const n = name.toLowerCase();
  if (ignore.has(n)) return false;
  if (KEEP_ATTRS.has(n)) return true;
  if (n.startsWith('aria-')) return true;
  if (n.startsWith('data-testid') || n === 'data-test') return true;
  return false;
}

function attrsOf(el: Element, ignoreAttrs: Set<string>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const attr of Array.from(el.attributes)) {
    if (!shouldKeepAttr(attr.name, ignoreAttrs)) continue;
    let v = attr.value;
    if (attr.name.toLowerCase() === 'class') {
      v = v
        .split(/\s+/)
        .filter(Boolean)
        .filter((c) => !/^css-[a-z0-9]+$/i.test(c) && !/^jsx-\d+$/i.test(c))
        .sort()
        .join(' ');
    }
    out[attr.name.toLowerCase()] = v;
  }
  return out;
}

function pathSegment(el: Element, indexAmongType: number): string {
  const tag = el.tagName.toLowerCase();
  const id = el.getAttribute('id');
  if (id) return `${tag}#${cssEscape(id)}`;
  const testId = el.getAttribute('data-testid') || el.getAttribute('data-test');
  if (testId) return `${tag}[data-testid="${cssEscape(testId)}"]`;
  return `${tag}:nth(${indexAmongType})`;
}

function cssEscape(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

function isIgnoredElement(el: Element, ignoreSelectors: string[]): boolean {
  const tag = el.tagName.toLowerCase();
  if (SKIP_TAGS.has(tag)) return true;
  for (const sel of ignoreSelectors) {
    try {
      if (el.matches?.(sel)) return true;
    } catch {
      /* ignore invalid selectors */
    }
  }
  return false;
}

function declarativeShadowTemplate(el: Element): Element | null {
  for (const child of Array.from(el.children)) {
    if (child.tagName.toLowerCase() !== 'template') continue;
    const mode =
      child.getAttribute('shadowrootmode') ||
      child.getAttribute('shadowroot') ||
      (child as HTMLElement & { shadowRootMode?: string }).shadowRootMode;
    if (mode === 'open' || mode === '' || child.hasAttribute('shadowroot')) return child;
  }
  return null;
}

function walkChildren(
  parent: ParentNode,
  parentPath: string,
  ignoreAttrs: Set<string>,
  ignoreSelectors: string[],
  includeShadow: boolean,
): DomNode[] {
  const childIndex: { [tag: string]: number } = {};
  const children: DomNode[] = [];
  for (const child of Array.from(parent.childNodes)) {
    const next = walk(child, parentPath, ignoreAttrs, ignoreSelectors, childIndex, includeShadow);
    if (next) children.push(next);
  }
  return children;
}

function walk(
  node: Node,
  parentPath: string,
  ignoreAttrs: Set<string>,
  ignoreSelectors: string[],
  siblingIndex: { [tag: string]: number },
  includeShadow: boolean,
): DomNode | null {
  if (node.nodeType === 3 /* TEXT */) {
    const text = collapseText(node.textContent || '');
    if (!text) return null;
    return {
      kind: 'text',
      text,
      attrs: {},
      children: [],
      path: `${parentPath} > #text`,
    };
  }

  if (node.nodeType !== 1 /* ELEMENT */) return null;
  const el = node as Element;
  const tag = el.tagName.toLowerCase();

  // Declarative shadow templates are consumed via parent, not as normal children
  if (tag === 'template' && (el.hasAttribute('shadowrootmode') || el.hasAttribute('shadowroot'))) {
    return null;
  }

  if (isIgnoredElement(el, ignoreSelectors)) return null;

  const idx = siblingIndex[tag] ?? 0;
  siblingIndex[tag] = idx + 1;
  const segment = pathSegment(el, idx);
  const path = parentPath ? `${parentPath} > ${segment}` : segment;

  if (LEAF_TAGS.has(tag)) {
    return {
      kind: 'element',
      tag,
      attrs: attrsOf(el, ignoreAttrs),
      children: [],
      path,
    };
  }

  const children = walkChildren(el, path, ignoreAttrs, ignoreSelectors, includeShadow);

  if (includeShadow) {
    const decl = declarativeShadowTemplate(el);
    if (decl) {
      const shadowPath = `${path} > #shadow-root(open)`;
      const tpl = decl as Element & { content?: ParentNode };
      const shadowChildren = walkChildren(
        tpl.content || decl,
        shadowPath,
        ignoreAttrs,
        ignoreSelectors,
        includeShadow,
      );
      children.unshift({
        kind: 'shadow-root',
        tag: 'shadow-root',
        attrs: { mode: 'open' },
        children: shadowChildren,
        path: shadowPath,
        hasShadow: true,
      });
    }
  }

  return {
    kind: 'element',
    tag,
    attrs: attrsOf(el, ignoreAttrs),
    children,
    path,
    hasShadow: includeShadow && Boolean(declarativeShadowTemplate(el)),
  };
}

function toDocumentHtml(html: string): string {
  const trimmed = html.trim();
  if (/^<!DOCTYPE/i.test(trimmed) || /^<html[\s>]/i.test(trimmed)) return trimmed;
  if (/^<body[\s>]/i.test(trimmed)) return `<!DOCTYPE html><html>${trimmed}</html>`;
  return `<!DOCTYPE html><html><body>${trimmed}</body></html>`;
}

/** Parse HTML string into a normalized DomNode tree rooted at <body>. */
export function serializeHtml(html: string, options: SerializeOptions = {}): DomNode {
  const ignoreAttrs = new Set((options.ignoreAttrs || []).map((a) => a.toLowerCase()));
  const ignoreSelectors = options.ignoreSelectors || [];
  const includeShadow = options.includeShadow !== false;

  const { document } = parseHTML(toDocumentHtml(html));
  const body = document.body || document.documentElement;
  if (!body) {
    return { kind: 'element', tag: 'body', attrs: {}, children: [], path: 'body' };
  }

  const children = walkChildren(body, 'body', ignoreAttrs, ignoreSelectors, includeShadow);
  return {
    kind: 'element',
    tag: 'body',
    attrs: {},
    children,
    path: 'body',
  };
}

export function countNodes(node: DomNode): number {
  return 1 + node.children.reduce((n, c) => n + countNodes(c), 0);
}

export function countShadowRoots(node: DomNode): number {
  let n = node.kind === 'shadow-root' ? 1 : 0;
  for (const c of node.children) n += countShadowRoots(c);
  return n;
}

/**
 * Browser serializer — walks light DOM + open shadow roots.
 * Kept as a string for page.evaluate (Playwright).
 */
export function browserSerializeSource(includeShadow = true): string {
  return `(() => {
    const INCLUDE_SHADOW = ${includeShadow ? 'true' : 'false'};
    const SKIP = new Set(['SCRIPT','STYLE','NOSCRIPT','LINK','META']);
    const LEAF = new Set(['SVG','PATH','CANVAS','IFRAME','VIDEO','AUDIO','IMG']);
    const KEEP = new Set(['id','class','name','type','role','href','src','alt','title','value','placeholder','for','action','method','data-testid','data-test','slot','aria-label','aria-labelledby','aria-describedby','aria-hidden','aria-expanded','aria-checked','aria-current','aria-live','aria-atomic']);
    const collapse = (s) => s.replace(/\\s+/g, ' ').trim();
    const keepAttr = (n) => {
      n = n.toLowerCase();
      if (n.startsWith('aria-')) return true;
      return KEEP.has(n);
    };
    const attrsOf = (el) => {
      const out = {};
      for (const a of el.attributes) {
        if (!keepAttr(a.name)) continue;
        let v = a.value;
        if (a.name.toLowerCase() === 'class') {
          v = v.split(/\\s+/).filter(Boolean).filter((c) => !/^css-[a-z0-9]+$/i.test(c) && !/^jsx-\\d+$/i.test(c)).sort().join(' ');
        }
        out[a.name.toLowerCase()] = v;
      }
      return out;
    };
    const seg = (el, idx) => {
      const tag = el.tagName.toLowerCase();
      if (el.id) return tag + '#' + el.id;
      const tid = el.getAttribute('data-testid') || el.getAttribute('data-test');
      if (tid) return tag + '[data-testid="' + tid + '"]';
      return tag + ':nth(' + idx + ')';
    };
    const walk = (node, parentPath, sib) => {
      if (node.nodeType === 3) {
        const text = collapse(node.textContent || '');
        if (!text) return null;
        return { kind: 'text', text, attrs: {}, children: [], path: parentPath + ' > #text' };
      }
      if (node.nodeType !== 1) return null;
      const el = node;
      if (SKIP.has(el.tagName)) return null;
      const tag = el.tagName.toLowerCase();
      const idx = sib[tag] || 0;
      sib[tag] = idx + 1;
      const path = parentPath ? parentPath + ' > ' + seg(el, idx) : seg(el, idx);
      if (LEAF.has(el.tagName)) {
        return { kind: 'element', tag, attrs: attrsOf(el), children: [], path };
      }
      const childSib = {};
      const children = [];
      for (const c of el.childNodes) {
        const n = walk(c, path, childSib);
        if (n) children.push(n);
      }
      if (INCLUDE_SHADOW && el.shadowRoot) {
        const shadowPath = path + ' > #shadow-root(open)';
        const shadowSib = {};
        const shadowChildren = [];
        for (const c of el.shadowRoot.childNodes) {
          const n = walk(c, shadowPath, shadowSib);
          if (n) shadowChildren.push(n);
        }
        children.unshift({
          kind: 'shadow-root',
          tag: 'shadow-root',
          attrs: { mode: 'open' },
          children: shadowChildren,
          path: shadowPath,
          hasShadow: true,
        });
      }
      return {
        kind: 'element',
        tag,
        attrs: attrsOf(el),
        children,
        path,
        hasShadow: Boolean(INCLUDE_SHADOW && el.shadowRoot),
      };
    };
    const body = document.body;
    const sib = {};
    const children = [];
    for (const c of body.childNodes) {
      const n = walk(c, 'body', sib);
      if (n) children.push(n);
    }
    return { kind: 'element', tag: 'body', attrs: {}, children, path: 'body' };
  })()`;
}

/** Detect framework hints from SSR HTML. */
export function detectFrameworkHints(html: string): string[] {
  const hints: string[] = [];
  if (/__NEXT_DATA__/.test(html) || /\/_next\//.test(html)) hints.push('next.js');
  if (/__remixContext|data-remix-|remix\.run/i.test(html)) hints.push('remix');
  if (/data-reactroot|data-reactid|__reactFiber/.test(html)) hints.push('react');
  if (/ng-version=|ng-server/.test(html)) hints.push('angular');
  if (/data-server-rendered="true"|__nuxt|data-v-[a-f0-9]{5,}/.test(html)) hints.push('vue/nuxt');
  if (/shadowrootmode|shadowroot=/.test(html)) hints.push('declarative-shadow-dom');
  if (/animate-pulse|skeleton/i.test(html)) hints.push('loading-shell');
  return hints;
}
