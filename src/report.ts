import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import type { AuditReport, DomMismatch } from './types.js';

export function writeJsonReport(report: AuditReport, outPath: string): string {
  const abs = resolve(outPath);
  mkdirSync(dirname(abs), { recursive: true });
  writeFileSync(abs, JSON.stringify(report, null, 2), 'utf8');
  return abs;
}

export function renderHtmlReport(report: AuditReport): string {
  const rows = report.mismatches
    .slice(0, 500)
    .map(
      (m) => `<tr class="sev-${esc(m.severity || 'high')}">
      <td><code>${esc(m.kind)}</code></td>
      <td><span class="sev">${esc(m.severity || '—')}</span> · ${esc(m.category || '—')}</td>
      <td><code>${esc(m.path)}</code><div class="msg">${esc(m.message)}</div>
      ${m.sourceHint ? `<div class="hint">Source: ${esc(m.sourceHint)}</div>` : ''}
      ${m.suggestion ? `<div class="hint">${esc(m.suggestion)}</div>` : ''}</td>
      <td><code>${esc(m.server ?? '—')}</code></td>
      <td><code>${esc(m.client ?? '—')}</code></td>
    </tr>`,
    )
    .join('\n');

  const hazardRows = (report.hazards || [])
    .slice(0, 100)
    .map(
      (h) => `<tr>
      <td><code>${esc(h.rule)}</code></td>
      <td><code>${esc(h.file)}:${h.line}</code></td>
      <td>${esc(h.hint)}</td>
      <td><code>${esc(h.snippet)}</code></td>
    </tr>`,
    )
    .join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Phantasm report — ${esc(report.url)}</title>
  <style>
    :root { color-scheme: dark; --bg:#0f1412; --panel:#171e1b; --line:#2c3a33; --text:#f3f7f4; --muted:#c5d5cc; --accent:#d4a373; --bad:#e07070; --ok:#6fcf97; --mid:#e0b35a; }
    body { margin:0; font:16px/1.55 "Source Sans 3", system-ui, sans-serif; background:var(--bg); color:var(--text); }
    main { max-width:1140px; margin:0 auto; padding:2rem 1.25rem 4rem; }
    h1 { font-family: Georgia, serif; font-size:1.75rem; margin:0 0 .5rem; }
    h2 { font-family: Georgia, serif; font-size:1.25rem; margin:1.75rem 0 .65rem; }
    .meta { color:var(--muted); margin-bottom:1.25rem; }
    .pill { display:inline-block; padding:.25rem .6rem; border-radius:999px; background:var(--panel); border:1px solid var(--line); margin:0 .35rem .35rem 0; color:var(--muted); font-size:.86rem; }
    .pill.bad { color:var(--bad); border-color:#5a3030; }
    .pill.ok { color:var(--ok); border-color:#2a4a38; }
    table { width:100%; border-collapse:collapse; background:var(--panel); border:1px solid var(--line); }
    th, td { text-align:left; padding:.6rem .7rem; border-bottom:1px solid var(--line); vertical-align:top; font-size:.9rem; color:#e8f0eb; }
    th { color:var(--muted); font-weight:600; }
    code { font-family: ui-monospace, Menlo, monospace; font-size:.82rem; word-break:break-word; color:#dce8e1; }
    .msg { color:var(--muted); margin-top:.25rem; }
    .hint { color:var(--accent); margin-top:.35rem; font-size:.86rem; }
    .sev { text-transform:uppercase; font-size:.72rem; letter-spacing:.04em; font-weight:700; }
    tr.sev-high .sev { color:var(--bad); }
    tr.sev-medium .sev { color:var(--mid); }
    tr.sev-low .sev { color:var(--muted); }
  </style>
</head>
<body>
<main>
  <h1>Phantasm hydration report</h1>
  <p class="meta">${esc(report.url)} · ${esc(report.generatedAt)} · profile ${esc(report.meta.profile)}</p>
  <p>
    <span class="pill ${report.ok ? 'ok' : 'bad'}">${report.ok ? 'PASS' : 'FAIL'} — ${report.summary.mismatches} mismatch${report.summary.mismatches === 1 ? '' : 'es'}</span>
    <span class="pill">High ${report.summary.highSeverity}</span>
    <span class="pill">SSR ${report.summary.serverNodes}</span>
    <span class="pill">Client ${report.summary.clientNodes}</span>
    <span class="pill">Shadow roots ${report.summary.shadowRoots}</span>
    <span class="pill">TS hazards ${report.summary.hazards}</span>
  </p>
  ${
    report.meta.frameworkHints?.length
      ? `<p class="meta">Detected: ${report.meta.frameworkHints.map(esc).join(', ')}</p>`
      : ''
  }
  ${
    report.meta.authWarning
      ? `<p class="meta" style="color:var(--mid)">${esc(report.meta.authWarning)}</p>`
      : ''
  }
  ${
    report.meta.finalUrl && report.meta.redirected
      ? `<p class="meta">Final URL: ${esc(report.meta.finalUrl)}</p>`
      : ''
  }
  ${
    report.summary.baselined
      ? `<p class="meta">Baselined (allowlisted): ${report.summary.baselined}</p>`
      : ''
  }
  ${
    report.meta.ssrHtmlPreview || report.meta.clientHtmlPreview
      ? `<h2>SSR ↔ client HTML preview</h2>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:1rem">
    <pre style="white-space:pre-wrap;background:#12141a;padding:.75rem;border-radius:8px;font-size:.78rem">${esc(report.meta.ssrHtmlPreview || '')}</pre>
    <pre style="white-space:pre-wrap;background:#12141a;padding:.75rem;border-radius:8px;font-size:.78rem">${esc(report.meta.clientHtmlPreview || '')}</pre>
  </div>`
      : ''
  }
  <h2>DOM mismatches</h2>
  ${
    report.mismatches.length
      ? `<table>
    <thead><tr><th>Kind</th><th>Severity</th><th>Path / advice</th><th>SSR</th><th>Client</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>`
      : '<p class="meta">No structural mismatches detected.</p>'
  }
  <h2>TypeScript / JS hydration hazards</h2>
  ${
    hazardRows
      ? `<table>
    <thead><tr><th>Rule</th><th>Location</th><th>Hint</th><th>Snippet</th></tr></thead>
    <tbody>${hazardRows}</tbody>
  </table>`
      : '<p class="meta">No source scan (pass projectPath) or no hazards found.</p>'
  }
</main>
</body>
</html>`;
}

export function writeHtmlReport(report: AuditReport, outPath: string): string {
  const abs = resolve(outPath);
  mkdirSync(dirname(abs), { recursive: true });
  writeFileSync(abs, renderHtmlReport(report), 'utf8');
  return abs;
}

/** GitHub-compatible SARIF 2.1.0 for code scanning / PR annotations. */
export function writeSarifReport(report: AuditReport, outPath: string): string {
  const abs = resolve(outPath);
  mkdirSync(dirname(abs), { recursive: true });
  const results = [
    ...report.mismatches.map((m) => ({
      ruleId: `dom/${m.kind}`,
      level: m.severity === 'low' ? 'note' : m.severity === 'medium' ? 'warning' : 'error',
      message: { text: `${m.message}${m.suggestion ? ` — ${m.suggestion}` : ''}` },
      locations: [
        {
          physicalLocation: {
            artifactLocation: { uri: report.url },
            region: { startLine: 1 },
          },
        },
      ],
      properties: { path: m.path, category: m.category },
    })),
    ...report.hazards.map((h) => ({
      ruleId: `src/${h.rule}`,
      level: h.severity === 'low' ? 'note' : h.severity === 'medium' ? 'warning' : 'error',
      message: { text: h.hint },
      locations: [
        {
          physicalLocation: {
            artifactLocation: { uri: h.file },
            region: { startLine: h.line },
          },
        },
      ],
    })),
  ];

  const sarif = {
    $schema: 'https://json.schemastore.org/sarif-2.1.0.json',
    version: '2.1.0',
    runs: [
      {
        tool: {
          driver: {
            name: 'phantasm',
            informationUri: 'https://github.com/anik-paul-dev',
            version: '0.1.0',
            rules: [],
          },
        },
        results,
      },
    ],
  };
  writeFileSync(abs, JSON.stringify(sarif, null, 2), 'utf8');
  return abs;
}

export function formatConsoleSummary(report: AuditReport): string {
  const lines = [
    `Phantasm — ${report.ok ? 'PASS' : 'FAIL'} (profile=${report.meta.profile})`,
    `URL: ${report.url}`,
    `Mismatches: ${report.summary.mismatches} (high=${report.summary.highSeverity})`,
    `SSR nodes: ${report.summary.serverNodes} · Client: ${report.summary.clientNodes} · Shadow roots: ${report.summary.shadowRoots}`,
  ];
  if (report.meta.frameworkHints?.length) {
    lines.push(`Framework: ${report.meta.frameworkHints.join(', ')}`);
  }
  if (report.summary.hazards) lines.push(`TS/JS hazards: ${report.summary.hazards}`);
  const kinds = Object.entries(report.summary.byKind);
  if (kinds.length) lines.push('By kind: ' + kinds.map(([k, n]) => `${k}=${n}`).join(', '));
  const cats = Object.entries(report.summary.byCategory || {});
  if (cats.length) lines.push('By category: ' + cats.map(([k, n]) => `${k}=${n}`).join(', '));

  const preview = report.mismatches.slice(0, 12);
  for (const m of preview) {
    lines.push(`  • [${m.severity}/${m.category}] ${m.kind} ${m.path}`);
    lines.push(`      ${m.message}`);
  }
  if (report.mismatches.length > preview.length) {
    lines.push(`  …and ${report.mismatches.length - preview.length} more`);
  }
  for (const h of report.hazards.slice(0, 5)) {
    lines.push(`  ⚠ ${h.file}:${h.line} [${h.rule}] ${h.hint}`);
  }
  return lines.join('\n');
}

function esc(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function mismatchFingerprint(list: DomMismatch[]): string {
  return list.map((m) => `${m.kind}|${m.path}|${m.attr || ''}`).join('\n');
}
