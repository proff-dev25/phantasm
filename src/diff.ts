import type { DomMismatch, DomNode } from './types.js';

function attrSig(attrs: Record<string, string>): string {
  return Object.keys(attrs)
    .sort()
    .map((k) => `${k}=${attrs[k]}`)
    .join(' ');
}

function summarize(node: DomNode): string {
  if (node.kind === 'text') return `#text "${node.text}"`;
  if (node.kind === 'shadow-root') return `#shadow-root(${node.attrs.mode || 'open'})`;
  const a = attrSig(node.attrs);
  return `<${node.tag}${a ? ' ' + a : ''}>`;
}

/**
 * Structural diff of two normalized DOM trees.
 * Aligns children by index within the same parent (hydration order is stable for SSR).
 */
export function diffTrees(server: DomNode, client: DomNode): DomMismatch[] {
  const out: DomMismatch[] = [];
  walk(server, client, out);
  return out;
}

function walk(server: DomNode | null, client: DomNode | null, out: DomMismatch[]): void {
  if (server && !client) {
    out.push({
      kind: 'missing-in-client',
      path: server.path,
      message: `Present in SSR, missing after hydration: ${summarize(server)}`,
      server: summarize(server),
    });
    return;
  }
  if (!server && client) {
    out.push({
      kind: 'extra-in-client',
      path: client.path,
      message: `Absent in SSR, present after hydration: ${summarize(client)}`,
      client: summarize(client),
    });
    return;
  }
  if (!server || !client) return;

  if (server.kind !== client.kind) {
    out.push({
      kind: 'tag',
      path: server.path,
      message: `Node kind differs (SSR ${server.kind} vs client ${client.kind})`,
      server: summarize(server),
      client: summarize(client),
    });
    return;
  }

  if (server.kind === 'text' && client.kind === 'text') {
    if (server.text !== client.text) {
      out.push({
        kind: 'text',
        path: server.path,
        message: 'Text content differs after hydration',
        server: server.text,
        client: client.text,
      });
    }
    return;
  }

  if (server.kind === 'shadow-root' || client.kind === 'shadow-root') {
    if (server.kind !== client.kind) {
      out.push({
        kind: 'shadow',
        path: server.path || client.path,
        message: 'Shadow root presence differs between SSR and client',
        server: summarize(server),
        client: summarize(client),
      });
    }
    const maxShadow = Math.max(server.children.length, client.children.length);
    for (let i = 0; i < maxShadow; i++) {
      walk(server.children[i] ?? null, client.children[i] ?? null, out);
    }
    return;
  }

  if (server.tag !== client.tag) {
    out.push({
      kind: 'tag',
      path: server.path,
      message: `Tag differs (<${server.tag}> vs <${client.tag}>)`,
      server: summarize(server),
      client: summarize(client),
    });
  }

  if (Boolean(server.hasShadow) !== Boolean(client.hasShadow)) {
    out.push({
      kind: 'shadow',
      path: server.path,
      message: server.hasShadow
        ? 'SSR declared a shadow root but client host has none'
        : 'Client attached an open shadow root not present in SSR (use declarative shadow DOM for parity)',
      server: server.hasShadow ? 'shadow' : 'light-only',
      client: client.hasShadow ? 'shadow' : 'light-only',
    });
  }

  const keys = new Set([...Object.keys(server.attrs), ...Object.keys(client.attrs)]);
  for (const key of [...keys].sort()) {
    const sv = server.attrs[key];
    const cv = client.attrs[key];
    if (sv === cv) continue;
    out.push({
      kind: 'attr',
      path: server.path,
      attr: key,
      message: `Attribute "${key}" differs`,
      server: sv ?? '(missing)',
      client: cv ?? '(missing)',
    });
  }

  const max = Math.max(server.children.length, client.children.length);
  for (let i = 0; i < max; i++) {
    walk(server.children[i] ?? null, client.children[i] ?? null, out);
  }
}

export function summarizeByKind(mismatches: DomMismatch[]): Record<string, number> {
  const byKind: Record<string, number> = {};
  for (const m of mismatches) {
    byKind[m.kind] = (byKind[m.kind] || 0) + 1;
  }
  return byKind;
}
